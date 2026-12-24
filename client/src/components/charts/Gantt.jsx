// Custom Gantt chart. With `time` it dims the future and draws a cursor;
// with `onSeek` a click moves playback to that moment.
import { useState } from 'react'
import { processColor } from '../ui.jsx'
import { timeTicks } from './data.js'

const UNIT = 22 // minimum pixels per time unit before the chart scrolls
const WINDOW = 200 // longest stretch drawn at once
const HATCH = 'repeating-linear-gradient(45deg, var(--chart-muted) 0 4px, var(--chart-grid) 4px 8px)'

const describe = (s) =>
  `Core ${s.core}: ${s.type === 'switching' ? `context switch to ${s.pid}` : s.pid}, t=${s.start} to ${s.end} (${s.end - s.start} unit${s.end - s.start === 1 ? '' : 's'})`

export default function Gantt({ result, time, onSeek, span }) {
  const [hovered, setHovered] = useState(null)
  const { segments, settings, metrics, processes } = result
  // `span` lets several charts share one time scale.
  const total = span ?? metrics.makespan
  const [chosen, setPage] = useState(0)
  const pages = Math.ceil(total / WINDOW)
  // With a playback cursor the window follows it; otherwise the reader pages through.
  const page = Math.min(time === undefined ? chosen : Math.floor(Math.max(0, time - 1) / WINDOW), pages - 1)
  const from = page * WINDOW
  const end = Math.min(total - from, WINDOW)
  const percent = (t) => `${(t / end) * 100}%`
  const visible = segments
    .filter((s) => s.end > from && s.start < from + end)
    .map((s) => ({ ...s, left: Math.max(s.start - from, 0), right: Math.min(s.end - from, end) }))
  const cores = Array.from({ length: settings.cores }, (_, i) => i + 1)

  const seek = (event) => {
    const box = event.currentTarget.getBoundingClientRect()
    onSeek(Math.min(metrics.makespan, from + Math.floor(((event.clientX - box.left) / box.width) * end)))
  }

  return (
    <div>
      <div className="flex gap-2">
        <div className="w-14 shrink-0 space-y-1 font-mono text-xs text-slate-400">
          {cores.map((core) => <p key={core} className="h-7 leading-7">Core {core}</p>)}
        </div>
        <div className="grow overflow-x-auto pr-3 pb-1">
          <div className={`relative ${onSeek ? 'cursor-pointer' : ''}`} style={{ minWidth: end * UNIT }} onClick={onSeek ? seek : undefined}>
            <div className="space-y-1">
              {cores.map((core) => (
                <div key={core} className="relative h-7 rounded bg-bg">
                  {visible.filter((s) => s.core === core).map((s) => (
                    <div
                      key={s.start}
                      className="absolute inset-y-0 overflow-hidden rounded border-x border-surface text-center font-mono text-xs leading-7 font-semibold text-slate-950"
                      style={{
                        left: percent(s.left),
                        width: percent(s.right - s.left),
                        background: s.type === 'switching' ? HATCH : processColor(s.pid, processes),
                        opacity: time === undefined || s.start < time ? 1 : 0.3,
                      }}
                      title={describe(s)}
                      onPointerEnter={() => setHovered(s)}
                      onPointerLeave={() => setHovered(null)}
                    >
                      {s.type === 'running' && s.pid}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {time !== undefined && <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-ink" style={{ left: percent(Math.min(Math.max(time - from, 0), end)) }} />}
            <div className="relative mt-1 h-4 font-mono text-xs text-slate-500">
              {timeTicks(end).map((t) => <span key={t} className={`absolute ${t ? '-translate-x-1/2' : ''}`} style={{ left: percent(t) }}>{from + t}</span>)}
            </div>
          </div>
        </div>
      </div>
      {pages > 1 && (
        <div className="mt-1 flex items-center gap-2 font-mono text-xs text-slate-400">
          {time === undefined && <button className="btn px-2 py-0" onClick={() => setPage(page - 1)} disabled={page === 0}>Earlier</button>}
          <span>t = {from} to {from + end} of {total}</span>
          {time === undefined && <button className="btn px-2 py-0" onClick={() => setPage(page + 1)} disabled={page === pages - 1}>Later</button>}
        </div>
      )}
      <p className="mt-1 min-h-5 font-mono text-xs text-slate-400">
        {hovered ? describe(hovered) : `Time units. Gaps are idle time${settings.switchOverhead ? ', hatched bars are context switches' : ''}.`}
      </p>
    </div>
  )
}
