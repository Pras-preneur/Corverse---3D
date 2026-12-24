import { useState } from 'react'
import { motion } from 'framer-motion'
import { MODEL_NOTE } from '../content/topics.js'
import { LIMITS, MAX_CORES } from '../engine/index.js'
import { PageHeader, Panel } from '../components/ui.jsx'

const FORMULAS = [
  ['Turnaround', 'completion − arrival'],
  ['Waiting', 'turnaround − burst (includes switch overhead waited through)'],
  ['Response', 'first start − arrival'],
  ['Makespan', 'last completion − time 0'],
  ['Utilization', 'busy execution time ÷ (cores × makespan) × 100'],
  ['Load imbalance', 'highest core busy time − lowest core busy time'],
]

const ASSUMPTIONS = [
  'One global ready queue; free cores are filled from the lowest core ID.',
  'All times are whole units. There is no input or output, so no Blocked state.',
  'Ties are broken by arrival time, then PID. Round Robin uses queue order.',
  'A context switch is counted when a core loads a different process from its last one. The first load is free.',
  'Aging is earned while waiting, kept while running and cleared on preemption.',
  'A process runs at least 1 unit before priority preemption can remove it.',
]

const COMMANDS = 'npm install\nnpm run dev\nnpm test'

function Calculator() {
  const [v, setV] = useState({ arrival: 2, wait: 3, burst: 5, pause: 0 })
  const start = v.arrival + v.wait
  const completion = start + v.burst + v.pause
  const turnaround = completion - v.arrival
  const sliders = [['arrival', 'Arrives at', 0, 10], ['wait', 'Waits before starting', 0, 10], ['burst', 'Burst time', 1, 10], ['pause', 'Waits after being preempted', 0, 10]]
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-3">
        {sliders.map(([key, label, min, max]) => (
          <label key={key} className="block text-sm font-semibold">
            {label}: <span className="font-mono text-electric">{v[key]}</span>
            <input type="range" min={min} max={max} value={v[key]} onChange={(e) => setV({ ...v, [key]: Number(e.target.value) })} className="w-full accent-electric" />
          </label>
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-3 text-center">
        {[['First start', start], ['Completion', completion], ['Turnaround', turnaround], ['Waiting', turnaround - v.burst], ['Response', start - v.arrival]].map(([name, value]) => (
          <div key={name} className="rounded-xl bg-ink/5 p-3">
            <dt className="text-xs text-slate-400">{name}</dt>
            <motion.dd key={value} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="font-mono text-2xl text-electric">{value}</motion.dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Copy() {
  const [label, setLabel] = useState('Copy')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COMMANDS)
      setLabel('Copied ✓')
    } catch {
      setLabel('Copy not allowed here')
    }
  }
  return <button className="btn mt-2" onClick={copy}>{label}</button>
}

export default function About() {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader title="About">How CoreVerse 3D calculates what you see.</PageHeader>
      <Panel title="Method">
        <p>A scheduling engine advances one time unit at a time: completions, arrivals, aging, preemption, then dispatch. It records a snapshot for every unit. All pages read results from that engine.</p>
      </Panel>
      <Panel title="Assumptions">
        <ul className="list-inside list-disc space-y-1">{ASSUMPTIONS.map((a, i) => <motion.li key={a} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="rounded-lg px-2 py-0.5 hover:bg-electric/10">{a}</motion.li>)}</ul>
      </Panel>
      <Panel title="Metric formulas">
        <table className="data">
          <tbody>{FORMULAS.map(([name, formula]) => <tr key={name}><th>{name}</th><td>{formula}</td></tr>)}</tbody>
        </table>
      </Panel>
      <Panel title="Try the formulas">
        <Calculator />
      </Panel>
      <Panel title="Limitations">
        <p>{MODEL_NOTE}</p>
        <p className="mt-2 text-slate-400">
          Up to {LIMITS.processes} processes and {MAX_CORES} cores, burst times up to {LIMITS.burst}. Saved simulations go to the MySQL database, or stay in this browser when it is offline. There are no user accounts, so run it only on your own computer.
        </p>
      </Panel>
      <Panel title="Installation">
        <p>Needs Node 22.22 or newer. From the project folder:</p>
        <pre className="mt-2 rounded-lg bg-bg p-3 font-mono text-sm">{COMMANDS}</pre>
        <Copy />
      </Panel>
    </div>
  )
}
