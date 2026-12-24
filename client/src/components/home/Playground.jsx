// A small live simulator for the Home page. All numbers come from the real engine.
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { simulate } from '../../engine/index.js'
import { ALGORITHM_INFO } from '../../content/algorithms.js'
import { SAMPLES } from '../../content/samples.js'
import { useStore } from '../../store/useStore.js'
import { useLoop } from '../learn/useLoop.js'
import { processColor } from '../ui.jsx'

const between = (low, high) => low + Math.floor(Math.random() * (high - low + 1))
const randomJobs = () =>
  Array.from({ length: 6 }, (_, i) => ({ pid: `P${i + 1}`, arrival: i ? between(0, 6) : 0, burst: between(2, 8), priority: between(1, 5) }))

function Chip({ pid, color, left }) {
  return (
    <motion.span layout layoutId={`home-${pid}`} transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-sm font-semibold text-slate-950 shadow" style={{ background: color }}>
      {pid}
      {left !== undefined && <span className="rounded bg-black/15 px-1 text-xs">{left}</span>}
    </motion.span>
  )
}

export default function Playground() {
  const [jobs, setJobs] = useState(SAMPLES[0].processes)
  const [algorithm, setAlgorithm] = useState('rr')
  const [cores, setCores] = useState(2)
  const applySimulation = useStore((s) => s.applySimulation)

  const results = useMemo(
    () => Object.fromEntries(ALGORITHM_INFO.map((a) => [a.id, simulate(jobs, { algorithm: a.id, cores, ...a.options })])),
    [jobs, cores],
  )
  const result = results[algorithm]
  const { metrics, snapshots, settings } = result
  const { ref, time, playing, toggle, step } = useLoop(metrics.makespan, 700)
  const snapshot = snapshots[Math.min(time, snapshots.length - 1)]
  const color = (pid) => processColor(pid, jobs)
  const inState = (state) => jobs.filter((p) => snapshot.processes[p.pid].state.toLowerCase() === state)
  const worst = Math.max(...Object.values(results).map((r) => r.metrics.averageWaiting), 1)
  const best = Math.min(...Object.values(results).map((r) => r.metrics.averageWaiting))

  return (
    <div ref={ref} className="grid gap-4 lg:grid-cols-5">
      <div className="glass space-y-4 p-5 lg:col-span-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Algorithm">
          {ALGORITHM_INFO.map((a) => (
            <button key={a.id} className={`btn ${a.id === algorithm ? 'btn-primary' : ''}`} onClick={() => setAlgorithm(a.id)} aria-pressed={a.id === algorithm}>{a.short}</button>
          ))}
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold">
          Cores: <span className="w-4 font-mono text-electric">{cores}</span>
          <input type="range" min="1" max="4" value={cores} onChange={(e) => setCores(Number(e.target.value))} className="grow accent-electric" />
        </label>

        <div className="min-h-11 rounded-xl border border-dashed border-ready/60 p-2">
          <p className="mb-1 text-xs font-semibold text-ready">Ready queue</p>
          <div className="flex min-h-7 flex-wrap gap-1.5">{snapshot.ready.map((pid) => <Chip key={pid} pid={pid} color={color(pid)} />)}</div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {snapshot.cores.map((core) => (
            <div key={core.id} className={`min-h-20 rounded-xl border-2 p-2 text-center transition ${core.pid ? 'border-electric bg-electric/10 shadow-lg shadow-electric/20' : 'border-ink/10'}`}>
              <p className="mb-2 text-xs font-semibold text-slate-400">Core {core.id}</p>
              {core.pid ? <Chip pid={core.pid} color={color(core.pid)} left={snapshot.processes[core.pid].remaining} /> : <span className="text-xs text-slate-500">idle</span>}
            </div>
          ))}
        </div>
        <div className="flex min-h-9 flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-done">Done</span>
          {inState('completed').map((p) => <Chip key={p.pid} pid={p.pid} color={color(p.pid)} />)}
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-ink/10">
          <motion.div className="h-full bg-linear-to-r from-coral to-lavender" animate={{ width: `${(time / metrics.makespan) * 100}%` }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
          <button className="btn" onClick={step}>Step</button>
          <button className="btn" onClick={() => setJobs(randomJobs())}>🎲 Shuffle jobs</button>
          <span className="ml-auto font-mono text-sm text-electric">t = {time} / {metrics.makespan}</span>
        </div>
      </div>

      <div className="glass flex flex-col p-5 lg:col-span-2">
        <h3 className="text-lg font-bold">Algorithm showdown</h3>
        <p className="mb-3 text-sm text-slate-400">Average waiting time for these jobs. Shorter is better. Click a bar to watch it.</p>
        <div className="space-y-2">
          {ALGORITHM_INFO.map((a) => {
            const waiting = results[a.id].metrics.averageWaiting
            return (
              <button key={a.id} onClick={() => setAlgorithm(a.id)} className={`block w-full cursor-pointer rounded-lg p-2 text-left transition hover:bg-electric/10 ${a.id === algorithm ? 'bg-electric/10' : ''}`}>
                <span className="flex justify-between text-sm font-semibold">
                  <span>{a.short} {waiting === best && <span title="Lowest waiting time">🏆</span>}</span>
                  <span className="font-mono">{waiting.toFixed(2)}</span>
                </span>
                <span className="mt-1 block h-2.5 rounded-full bg-ink/10">
                  <motion.span className="block h-full rounded-full bg-linear-to-r from-crystal to-lavender" initial={{ width: 0 }} animate={{ width: `${(waiting / worst) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} />
                </span>
              </button>
            )
          })}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-center">
          {[['Turnaround', metrics.averageTurnaround.toFixed(2)], ['Response', metrics.averageResponse.toFixed(2)], ['Utilization', `${metrics.utilization.toFixed(0)}%`], ['Switches', metrics.contextSwitches]].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-ink/5 p-2">
              <dt className="text-xs text-slate-400">{label}</dt>
              <motion.dd key={value} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-mono text-lg text-electric">{value}</motion.dd>
            </div>
          ))}
        </dl>
        <Link to="/simulator" className="btn btn-primary mt-4" onClick={() => applySimulation({ processes: jobs, options: settings })}>
          Open these jobs in 3D →
        </Link>
      </div>
    </div>
  )
}
