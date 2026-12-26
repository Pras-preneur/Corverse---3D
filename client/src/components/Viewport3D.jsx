// The 3D view with its toolbar, hover details and core history.
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { useStore } from '../store/useStore.js'

const ProcessorScene = lazy(() => import('../scene/ProcessorScene.jsx'))

class SceneBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <p className="p-6 text-ready">The 3D view could not start on this device. Choose “2D view” above.</p>
  }
}

function Details({ result, hovered }) {
  const time = useStore((s) => Math.floor(s.playback.position))
  const snapshot = result.snapshots[Math.min(time, result.snapshots.length - 1)]
  let lines
  if (hovered.type === 'core') {
    const core = snapshot.cores[hovered.id - 1]
    lines = [`Core ${core.id}`, `Status: ${core.status}`, `Process: ${core.pid ?? 'none'}`, 'Click to focus']
  } else {
    const spec = result.processes.find((p) => p.pid === hovered.pid)
    const now = snapshot.processes[hovered.pid]
    if (!spec || !now) return null
    lines = [spec.pid, `State: ${now.state}`, `Arrival ${spec.arrival}, burst ${spec.burst}`, `Remaining ${now.remaining}`]
    if (result.settings.algorithm === 'priority') lines.push(`Priority ${now.priority}`)
  }
  return (
    <div className="glass pointer-events-none absolute top-2 left-2 p-3 font-mono text-xs">
      {lines.map((line) => <p key={line}>{line}</p>)}
    </div>
  )
}

function CoreHistory({ result, id, onClose }) {
  const runs = result.segments.filter((s) => s.core === id).slice(0, 200)
  const stats = result.metrics.cores[id - 1]
  return (
    <div className="glass absolute top-2 right-2 max-h-40 w-44 overflow-y-auto p-3 text-sm">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">Core {id} history</h3>
        <button className="btn px-2 py-0" onClick={onClose} aria-label="Close core history">×</button>
      </div>
      <p className="mt-1 text-slate-400">Whole run: {stats.utilization.toFixed(1)}% busy</p>
      <ul className="mt-2 space-y-1 font-mono text-xs">
        {runs.length === 0 && <li>Never used</li>}
        {runs.map((r) => <li key={r.start}>t={r.start}–{r.end} {r.type === 'switching' ? `switch to ${r.pid}` : r.pid}</li>)}
      </ul>
    </div>
  )
}

// What the inspected core is doing now, with the running process's control block.
function Inside({ result, id }) {
  const time = useStore((s) => Math.floor(s.playback.position))
  const snapshot = result.snapshots[Math.min(time, result.snapshots.length - 1)]
  const core = snapshot.cores[id - 1]
  const spec = result.processes.find((p) => p.pid === core.pid)
  const now = spec && snapshot.processes[core.pid]
  const text = {
    running: `Fetching, decoding and executing ${core.pid}’s instructions.`,
    switching: `Context switch: saving registers and loading ${core.pid}.`,
    idle: 'Idle: no process to run, so its units are dark.',
  }[core.status]
  const executed = spec ? spec.burst - now.remaining : 0
  const fields = spec && [
    ['Process', spec.pid],
    ['State', core.status === 'switching' ? 'loading' : now.state],
    ['Arrival', spec.arrival],
    ['Burst', spec.burst],
    ['Executed', executed],
    ['Remaining', now.remaining],
    ...(result.settings.algorithm === 'priority' ? [['Priority', now.priority]] : []),
  ]
  return (
    <div className="rounded-xl bg-ink/5 px-3 py-2 text-sm">
      <p role="status"><strong>Inside Core {id}:</strong> {text}</p>
      {fields && (
        <>
          <dl aria-label="Process control block" className="mt-2 flex flex-wrap gap-2 font-mono text-xs">
            {fields.map(([name, value]) => (
              <div key={name} className="rounded-lg border border-ink/10 px-3 py-1">
                <dt className="text-slate-500">{name}</dt>
                <dd className="text-base">{value}</dd>
              </div>
            ))}
          </dl>
          <progress className="mt-2 h-1.5 w-full accent-cyan" value={executed} max={spec.burst} aria-label={`${spec.pid} progress`} />
        </>
      )}
      <p className="text-xs text-slate-500">The unit activity is an illustration. The scheduler itself works in time units, not single instructions.</p>
    </div>
  )
}

function Overlay() {
  const status = useStore((s) => s.playback.status)
  const end = useStore((s) => s.playback.end)
  const time = useStore((s) => Math.floor(s.playback.position))
  const control = useStore((s) => s.control)
  const action = { playing: 'pause', paused: 'resume', ready: 'play', finished: 'restart' }[status]
  return (
    <div className="glass absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 p-2 whitespace-nowrap">
      <button className="btn px-2 py-1" onClick={() => control('stepBack')} disabled={time === 0} aria-label="Previous step">‹</button>
      <button className="btn btn-primary px-3 py-1" onClick={() => control(action)}>{status === 'playing' ? 'Pause' : 'Play'}</button>
      <button className="btn px-2 py-1" onClick={() => control('stepForward')} disabled={time >= end} aria-label="Next step">›</button>
      <span className="px-2 font-mono text-sm text-cyan">t = {time} / {end}</span>
    </div>
  )
}

export default function Viewport3D({ result, lowGraphics, onToggleGraphics }) {
  const container = useRef(null)
  const reducedMotion = useReducedMotion()
  const visible = useInView(container)
  const [command, setCommand] = useState({ type: 'overview' })
  const [hovered, setHovered] = useState(null)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    setCommand({ type: 'overview' })
    setSelected(null)
    setHovered(null)
  }, [result])

  const preset = (type) => {
    setSelected(null)
    setCommand({ type })
  }
  const selectCore = (id) => {
    setSelected(id)
    setCommand({ type: 'core', id })
  }
  const [blocked, setBlocked] = useState(false)
  const fullScreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await container.current.requestFullscreen()
    } catch {
      setBlocked(true)
    }
  }
  const following = command.type === 'follow' ? command.pid : ''

  return (
    <div ref={container} className="flex flex-col gap-2 bg-bg">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn px-3 py-1" onClick={() => preset('overview')}>Overview</button>
        <button className="btn px-3 py-1" onClick={() => preset('top')}>Top</button>
        <button className="btn px-3 py-1" onClick={() => preset('queue')}>Queue</button>
        <select className="field w-auto" aria-label="Look inside a core" value={selected ?? ''} onChange={(e) => (e.target.value ? selectCore(Number(e.target.value)) : preset('overview'))}>
          <option value="">Look inside a core…</option>
          {Array.from({ length: result.settings.cores }, (_, i) => <option key={i} value={i + 1}>Core {i + 1}</option>)}
        </select>
        <select
          className="field w-auto"
          aria-label="Follow process"
          value={following}
          onChange={(e) => (e.target.value ? setCommand({ type: 'follow', pid: e.target.value }) : preset('overview'))}
        >
          <option value="">Follow process…</option>
          {result.processes.map((p) => <option key={p.pid} value={p.pid}>{p.pid}</option>)}
        </select>
        <button className="btn px-3 py-1" onClick={() => preset('overview')}>Reset camera</button>
        <button className="btn px-3 py-1" onClick={onToggleGraphics} aria-pressed={lowGraphics}>
          Graphics: {lowGraphics ? 'low' : 'high'}
        </button>
        <button className="btn px-3 py-1" onClick={fullScreen}>Full screen</button>
        {blocked && <span className="text-xs text-ready" role="status">This browser doesn’t allow full screen here.</span>}
      </div>
      <div className="relative h-[72vh] min-h-96 grow overflow-hidden rounded-2xl border border-ink/10">
        <SceneBoundary>
          <Suspense fallback={<p className="p-6 text-slate-400">Loading the 3D view…</p>}>
            <ProcessorScene
              result={result}
              command={command}
              lowGraphics={lowGraphics}
              reducedMotion={reducedMotion}
              visible={visible}
              onHover={setHovered}
              onSelectCore={selectCore}
            />
          </Suspense>
        </SceneBoundary>
        {hovered && <Details result={result} hovered={hovered} />}
        {selected && selected <= result.settings.cores && <CoreHistory result={result} id={selected} onClose={() => preset('overview')} />}
        <Overlay />
      </div>
      {selected && selected <= result.settings.cores && <Inside result={result} id={selected} />}
      <p className="text-xs text-slate-500">Drag to rotate, scroll to zoom, right-drag to pan. Click a core to look inside it.</p>
    </div>
  )
}
