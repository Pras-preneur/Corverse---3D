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
    <div className="glass absolute top-2 right-2 bottom-16 w-52 overflow-y-auto p-3 text-sm">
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
      <div className="relative h-[60vh] min-h-80 grow overflow-hidden rounded-2xl border border-ink/10">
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
      <p className="text-xs text-slate-500">Drag to rotate, scroll to zoom, right-drag to pan. Click a core for its history.</p>
    </div>
  )
}
