import { useId, useMemo } from 'react'
import { LayoutGroup, motion } from 'framer-motion'
import { simulate, STATES } from '../../engine/index.js'
import { processColor } from '../ui.jsx'
import { useLoop } from './useLoop.js'

function Chip({ pid, processes }) {
  return (
    <motion.span layoutId={pid} className="inline-block rounded px-2 py-0.5 font-mono text-xs font-semibold text-slate-950" style={{ background: processColor(pid, processes) }}>
      {pid}
    </motion.span>
  )
}

function Zone({ label, active, children }) {
  return (
    <div className={`min-h-14 rounded-lg border p-2 ${active ? 'border-cyan' : 'border-ink/10'}`}>
      <p className="mb-1 text-xs text-slate-400">{label}</p>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  )
}

function Run({ run, result, time, lesson }) {
  const id = useId()
  const snapshot = result.snapshots[Math.min(time, result.snapshots.length - 1)]
  const { processes } = result
  const inState = (state) => processes.filter((p) => snapshot.processes[p.pid].state === state)
  const chip = (pid) => <Chip key={pid} pid={pid} processes={processes} />

  return (
    <LayoutGroup id={id}>
      <div className="space-y-2">
        <p className="text-sm font-semibold">
          {run.label}
          {lesson.showImbalance && <span className="ml-2 font-mono text-xs text-ready">imbalance {result.metrics.loadImbalance}</span>}
        </p>
        {lesson.track ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.values(STATES).map((state) => {
              const here = snapshot.processes[lesson.track].state === state
              return <Zone key={state} label={state[0].toUpperCase() + state.slice(1)} active={here}>{here && chip(lesson.track)}</Zone>
            })}
          </div>
        ) : (
          <>
            <Zone label="Ready queue">{snapshot.ready.map(chip)}</Zone>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(snapshot.cores.length, 4)}, minmax(0, 1fr))` }}>
              {snapshot.cores.map((core) => (
                <Zone key={core.id} label={`Core ${core.id}${core.status === 'switching' ? ' · switching' : ''}`} active={core.status === 'running'}>
                  {core.pid && <span className={core.status === 'switching' ? 'opacity-40' : ''}>{chip(core.pid)}</span>}
                </Zone>
              ))}
            </div>
            <Zone label="Completed">{inState('completed').map((p) => chip(p.pid))}</Zone>
          </>
        )}
      </div>
    </LayoutGroup>
  )
}

export default function LessonDemo({ lesson }) {
  const results = useMemo(() => lesson.runs.map((r) => simulate(r.processes, r.options)), [lesson])
  const end = Math.max(...results.map((r) => r.metrics.makespan))
  const { ref, time, playing, toggle, step } = useLoop(end)

  return (
    <figure ref={ref} className="mt-4 rounded-xl bg-bg/60 p-4">
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-slate-400">{lesson.watch}</span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-sm text-cyan">t = {time}</span>
          <button className="btn px-2 py-1" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
          <button className="btn px-2 py-1" onClick={step}>Step</button>
        </span>
      </figcaption>
      <div className={results.length > 1 ? 'grid gap-4 md:grid-cols-2' : ''}>
        {results.map((result, i) => <Run key={lesson.runs[i].label} run={lesson.runs[i]} result={result} time={time} lesson={lesson} />)}
      </div>
    </figure>
  )
}
