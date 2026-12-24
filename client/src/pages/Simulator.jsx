// Plays the engine's timeline in 3D, or in 2D where WebGL is unavailable.
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { motion } from 'framer-motion'
import { playback as pb } from '../engine/index.js'
import { useStore } from '../store/useStore.js'
import { useResult } from '../store/useResult.js'
import { api } from '../services/api.js'
import Gantt from '../components/charts/Gantt.jsx'
import Viewport3D from '../components/Viewport3D.jsx'
import { hasWebGL } from '../scene/webgl.js'
import OptionsForm from '../components/OptionsForm.jsx'
import { ErrorNotice, PageHeader, Panel, processColor } from '../components/ui.jsx'
import ProcessTable, { randomWorkload } from '../components/ProcessTable.jsx'
import FinalResult from '../components/FinalResult.jsx'
import { SAMPLES } from '../content/samples.js'

const LOG_LIMIT = 200

function useClock() {
  const playing = useStore((s) => s.playback.status === 'playing')
  useEffect(() => {
    if (!playing) return undefined
    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      useStore.getState().control('advance', (now - last) / 1000)
      last = now
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])
}

const Chip = ({ pid, processes, note }) => (
  <motion.span layoutId={`sim-${pid}`} transition={{ type: 'spring', stiffness: 320, damping: 28 }} className="inline-block rounded-md px-2 py-1 font-mono text-sm font-semibold text-slate-950 shadow" style={{ background: processColor(pid, processes) }}>
    {pid}{note !== undefined && ` · ${note}`}
  </motion.span>
)

// Space plays or pauses; the arrow keys step. Ignored while typing or on a button.
function useShortcuts() {
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, select, textarea, button, a') || e.ctrlKey || e.metaKey || e.altKey) return
      const { control, playback } = useStore.getState()
      if (e.code === 'Space') control({ playing: 'pause', paused: 'resume', ready: 'play', finished: 'restart' }[playback.status])
      else if (e.code === 'ArrowRight') control('stepForward')
      else if (e.code === 'ArrowLeft') control('stepBack')
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

function Controls() {
  const { status, speed, end } = useStore((s) => s.playback)
  // Subscribing to the whole number avoids a re-render on every frame.
  const time = useStore((s) => Math.floor(s.playback.position))
  const control = useStore((s) => s.control)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status === 'playing' && <button className="btn btn-primary" onClick={() => control('pause')}>Pause</button>}
        {status === 'paused' && <button className="btn btn-primary" onClick={() => control('resume')}>Resume</button>}
        {(status === 'ready' || status === 'finished') && (
          <button className="btn btn-primary" onClick={() => control(status === 'ready' ? 'play' : 'restart')}>
            {status === 'ready' ? 'Start' : 'Play again'}
          </button>
        )}
        <button className="btn" onClick={() => control('stepBack')} disabled={time === 0}>Previous</button>
        <button className="btn" onClick={() => control('stepForward')} disabled={time >= end}>Next</button>
        <button className="btn" onClick={() => control('restart')}>Restart</button>
        <button className="btn" onClick={() => control('reset')}>Reset</button>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <span className="w-24 font-mono text-cyan">t = {time} / {end}</span>
        <input type="range" className="grow" min={0} max={end} value={time} onChange={(e) => control('seek', Number(e.target.value))} aria-label="Timeline" />
      </label>
      <div className="flex items-center gap-2 text-sm">
        Speed
        {pb.SPEEDS.map((s) => (
          <button key={s} className={`btn px-2 py-1 ${s === speed ? 'border-cyan text-cyan' : ''}`} onClick={() => control('setSpeed', s)} aria-pressed={s === speed}>
            {s}x
          </button>
        ))}
      </div>
    </div>
  )
}

function Stage({ result }) {
  const time = useStore((s) => Math.floor(s.playback.position))
  const snapshot = result.snapshots[Math.min(time, result.snapshots.length - 1)]
  const { processes } = result
  const inState = (state) => processes.filter((p) => snapshot.processes[p.pid].state === state)
  const events = result.events.filter((e) => e.time <= snapshot.time).reverse()

  return (
    <div className="space-y-4">
      {time >= result.metrics.makespan && (
        <p className="animate-pop rounded-2xl bg-linear-to-r from-coral via-rose to-lavender p-4 text-center font-bold text-bg" role="status">
          🎉 All {processes.length} processes completed in {result.metrics.makespan} time units.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {snapshot.cores.map((core) => (
          <div key={core.id} className={`glass p-4 ${core.status === 'running' ? 'border-cyan shadow-[0_0_20px] shadow-cyan/30' : ''}`}>
            <p className="text-sm text-slate-400">Core {core.id} · {core.status}</p>
            <p className="mt-2 h-8">
              {core.pid ? <Chip pid={core.pid} processes={processes} note={`${snapshot.processes[core.pid].remaining} left`} /> : <span className="text-slate-600">no process</span>}
            </p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Panel title="New">
          <div className="flex flex-wrap gap-2 opacity-50">{inState('new').map((p) => <Chip key={p.pid} pid={p.pid} processes={processes} note={`at ${p.arrival}`} />)}</div>
        </Panel>
        <Panel title="Ready queue">
          <div className="flex flex-wrap gap-2">{snapshot.ready.map((pid) => <Chip key={pid} pid={pid} processes={processes} />)}</div>
        </Panel>
        <Panel title="Completed">
          <div className="flex flex-wrap gap-2">{inState('completed').map((p) => <Chip key={p.pid} pid={p.pid} processes={processes} />)}</div>
        </Panel>
      </div>
      <Panel title="Gantt chart">
        <Gantt result={result} time={snapshot.time} onSeek={(t) => useStore.getState().control('seek', t)} />
      </Panel>
      <FinalResult metrics={result.metrics} />
      <Panel title="Event log">
        <ul className="max-h-64 space-y-1 overflow-y-auto text-sm" aria-live="polite">
          {events.slice(0, LOG_LIMIT).map((e) => <motion.li key={`${e.time}-${e.type}-${e.pid}-${e.core}`} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="rounded-lg px-2 py-0.5 hover:bg-electric/10">{e.message}</motion.li>)}
          {events.length > LOG_LIMIT && <li className="text-slate-500">{events.length - LOG_LIMIT} earlier entries not shown.</li>}
        </ul>
      </Panel>
    </div>
  )
}

export default function Simulator() {
  const { result, errors } = useResult()
  const load = useStore((s) => s.load)
  const save = useStore((s) => s.saveSimulation)
  const [sheet, setSheet] = useState(false)
  const [saveState, setSaveState] = useState('') // '', 'saving' or a message
  // Output appears after Run, and goes away when an input changes.
  const processes = useStore((s) => s.processes)
  const options = useStore((s) => s.options)
  const ran = useStore((s) => s.ran)
  const { run, setProcesses } = useStore.getState()
  const current = Boolean(result) && ran?.processes === processes && ran?.options === options
  const output = useRef(null)
  const autoPlay = useRef(false)
  const { search } = useLocation()
  useClock()
  useShortcuts()

  const [webgl] = useState(hasWebGL)
  const view = useStore((s) => s.view)
  const lowChoice = useStore((s) => s.lowGraphics)
  const { setView, setLowGraphics } = useStore.getState()
  const lowGraphics = lowChoice ?? window.matchMedia('(max-width: 768px)').matches
  const flat = !webgl || view === '2d'

  // Replay from History runs straight away.
  useEffect(() => {
    if (search === '?replay') {
      autoPlay.current = true
      run()
    }
  }, [search, run])

  useEffect(() => {
    load(current ? result.metrics.makespan : 0)
    setSaveState('')
    if (current && autoPlay.current) {
      autoPlay.current = false
      useStore.getState().control('play')
    }
  }, [result, current, load])

  const onRun = () => {
    if (current) useStore.getState().control('restart')
    else {
      autoPlay.current = true
      run()
    }
    // Wait for the output to be on screen before scrolling to it.
    setTimeout(() => output.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  const onSave = async () => {
    const { processes, options } = useStore.getState()
    const name = `${options.algorithm.toUpperCase()} on ${options.cores} core(s), ${new Date().toLocaleString()}`
    setSaveState('saving')
    try {
      await api.create(name, { processes, options })
      setSaveState('Saved to the database')
    } catch (error) {
      if (error.offline) {
        save(name)
        setSaveState('Database offline: saved in this browser')
      } else setSaveState(error.message)
    }
  }

  return (
    <div>
      <PageHeader title="Simulator" actions={(
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-400" role="status">{saveState !== 'saving' && saveState}</span>
          <button className="btn" onClick={onSave} disabled={!current || saveState !== ''}>{saveState === 'saving' ? 'Saving…' : 'Save simulation'}</button>
        </div>
      )}>
        Step through time and follow each process from arrival to completion. Keys: Space plays or pauses, ← → step.
      </PageHeader>
      <Panel title="What is multi-core scheduling?" className="mb-4">
        <p className="text-slate-300">
          A processor has several cores, and each core can run one process at a time. When more processes are ready than there are cores,
          the operating system’s scheduler decides which one runs, on which core and for how long.
        </p>
        <p className="mt-2 text-slate-400">
          <strong>1.</strong> Enter your processes. <strong>2.</strong> Choose the algorithm and number of cores in Settings.
          <strong> 3.</strong> Press Run simulation. <strong>4.</strong> Follow each step and read the final result.
        </p>
      </Panel>
      <div className="grid gap-4 pb-20 lg:grid-cols-[20rem_1fr] lg:pb-0">
        <div className={`${sheet ? 'block' : 'hidden'} fixed inset-x-0 bottom-14 z-20 max-h-[60vh] space-y-4 overflow-y-auto border-t border-ink/10 bg-bg p-4 lg:static lg:block lg:max-h-none lg:border-0 lg:p-0`}>
          <Panel title="Settings"><OptionsForm /></Panel>
          {current && <Panel title="Playback"><Controls /></Panel>}
        </div>
        <div className="min-w-0 space-y-4">
          <Panel title="Processes">
            <div className="mb-3 flex flex-wrap gap-2">
              {SAMPLES.map((sample) => <button key={sample.id} className="btn px-3 py-1" title={sample.note} onClick={() => setProcesses(sample.processes)}>{sample.name}</button>)}
              <button className="btn px-3 py-1" onClick={() => setProcesses(randomWorkload())}>🎲 Random</button>
            </div>
            <ProcessTable />
            <button className="btn btn-primary mt-4 w-full py-3 text-base" onClick={onRun} disabled={!result}>▶ Run simulation</button>
          </Panel>
          <div ref={output} className="scroll-mt-4 space-y-4">
            {!result && <ErrorNotice errors={errors} />}
            {result && !current && <p className="glass p-6 text-center text-slate-400" role="status">Press <strong>Run simulation</strong> to see the step-by-step output and final result.</p>}
            {current && (
              <>
            <div className="flex flex-wrap items-center gap-2">
              {webgl ? (
                ['3d', '2d'].map((v) => (
                  <button key={v} className={`btn px-3 py-1 ${view === v ? 'border-cyan text-cyan' : ''}`} onClick={() => setView(v)} aria-pressed={view === v}>
                    {v.toUpperCase()} view
                  </button>
                ))
              ) : <p className="text-sm text-ready">This browser has no WebGL, so the 2D view is shown.</p>}
            </div>
            {!flat && <Viewport3D result={result} lowGraphics={lowGraphics} onToggleGraphics={() => setLowGraphics(!lowGraphics)} />}
            <Stage result={result} />
              </>
            )}
          </div>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-surface p-2 lg:hidden">
        <button className="btn w-full" onClick={() => setSheet(!sheet)} aria-expanded={sheet}>{sheet ? 'Hide controls' : 'Show controls'}</button>
      </div>
    </div>
  )
}
