import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { simulate } from '../engine/index.js'
import { ALGORITHM_INFO } from '../content/algorithms.js'
import { SAMPLES } from '../content/samples.js'
import { motion } from 'framer-motion'
import { useStore } from '../store/useStore.js'
import { useLoop } from '../components/learn/useLoop.js'
import Gantt from '../components/charts/Gantt.jsx'
import { PageHeader, Panel, Stat } from '../components/ui.jsx'
import NotFound from './NotFound.jsx'

function Steps({ steps }) {
  const [active, setActive] = useState(0)
  return (
    <>
      <ol className="space-y-2">
        {steps.map((step, i) => (
          <li key={step}>
            <button className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-3 text-left transition ${i === active ? 'bg-electric/15' : 'hover:bg-electric/5'}`} onClick={() => setActive(i)} aria-pressed={i === active}>
              <motion.span animate={{ scale: i === active ? 1.2 : 1 }} className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-sm font-bold ${i <= active ? 'bg-linear-to-br from-coral to-lavender text-bg' : 'bg-ink/10'}`}>{i + 1}</motion.span>
              {step}
            </button>
          </li>
        ))}
      </ol>
      <button className="btn mt-3" onClick={() => setActive((active + 1) % steps.length)}>{active === steps.length - 1 ? 'Start again ↺' : 'Next step →'}</button>
    </>
  )
}

function Slider({ label, value, min, max, onChange }) {
  return (
    <label className="flex items-center gap-3 text-sm font-semibold">
      <span className="w-24">{label}: <span className="font-mono text-electric">{value}</span></span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="grow accent-electric" />
    </label>
  )
}

function AnimatedDemo({ result }) {
  const { ref, time, playing, toggle, step } = useLoop(result.metrics.makespan, 700)
  return (
    <div ref={ref}>
      <div className="mb-3 flex items-center gap-2">
        <button className="btn px-3 py-1" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
        <button className="btn px-3 py-1" onClick={step}>Step</button>
        <span className="font-mono text-sm text-cyan">t = {time}</span>
      </div>
      <Gantt result={result} time={time} />
    </div>
  )
}

function Detail({ info }) {
  const navigate = useNavigate()
  const { setOptions, setProcesses } = useStore.getState()
  const [cores, setCores] = useState(2)
  const [quantum, setQuantum] = useState(2)
  const [preemptive, setPreemptive] = useState(true)
  const options = useMemo(
    () => ({ algorithm: info.id, cores, switchOverhead: 0, agingInterval: 0, lowerIsHigher: true, ...info.options, ...(info.id === 'rr' && { quantum }), ...(info.id === 'priority' && { preemptive }) }),
    [info, cores, quantum, preemptive],
  )
  const demo = useMemo(() => simulate(SAMPLES[0].processes, options), [options])

  const tryIt = () => {
    setProcesses(SAMPLES[0].processes)
    setOptions(options)
    navigate('/simulator')
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to="/algorithms" className="text-sm text-cyan">← All algorithms</Link>
      <PageHeader title={info.name} actions={<button className="btn btn-primary" onClick={tryIt}>Try in Simulator</button>}>
        {info.idea}
      </PageHeader>
      <Panel title="Steps"><Steps steps={info.steps} /></Panel>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Strengths">
          <ul className="list-inside list-disc text-done">{info.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
        </Panel>
        <Panel title="Weaknesses">
          <ul className="list-inside list-disc text-ready">{info.weaknesses.map((s) => <li key={s}>{s}</li>)}</ul>
        </Panel>
      </div>
      <Panel title="Live demo: change the settings">
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          <Slider label="Cores" value={cores} min={1} max={4} onChange={setCores} />
          {info.id === 'rr' && <Slider label="Quantum" value={quantum} min={1} max={8} onChange={setQuantum} />}
          {info.id === 'priority' && (
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={preemptive} onChange={(e) => setPreemptive(e.target.checked)} className="accent-electric" /> Preemptive</label>
          )}
        </div>
        <p className="mb-3 text-sm text-slate-400">
          P1 (arrives 0, burst 5), P2 (1, 3), P3 (2, 8), P4 (3, 2)
          {info.id === 'priority' && '; priorities 2, 1, 3, 2 (lower runs first)'}
        </p>
        <AnimatedDemo key={JSON.stringify(options)} result={demo} />
      </Panel>
      <div className="grid grid-cols-3 gap-4">
        <Stat label="Average waiting" value={demo.metrics.averageWaiting} decimals={2} />
        <Stat label="Average turnaround" value={demo.metrics.averageTurnaround} decimals={2} />
        <Stat label="Average response" value={demo.metrics.averageResponse} decimals={2} />
      </div>
    </div>
  )
}

export default function AlgorithmDetail() {
  const { id } = useParams()
  const info = ALGORITHM_INFO.find((a) => a.id === id)
  // The key resets the sliders when moving to another algorithm.
  return info ? <Detail key={info.id} info={info} /> : <NotFound />
}
