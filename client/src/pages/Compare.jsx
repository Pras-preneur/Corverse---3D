import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { simulate, validateInput } from '../engine/index.js'
import { ALGORITHM_INFO } from '../content/algorithms.js'
import { useLoop } from '../components/learn/useLoop.js'
import { useStore } from '../store/useStore.js'
import OptionsForm from '../components/OptionsForm.jsx'
import Gantt from '../components/charts/Gantt.jsx'
import MetricChart from '../components/charts/MetricChart.jsx'
import { ErrorNotice, PageHeader, Panel } from '../components/ui.jsx'

const METRICS = [
  ['Average waiting', 'averageWaiting', 2, 'min'],
  ['Average turnaround', 'averageTurnaround', 2, 'min'],
  ['Average response', 'averageResponse', 2, 'min'],
  ['Makespan', 'makespan', 0, 'min'],
  ['Utilization %', 'utilization', 1, 'max'],
  ['Context switches', 'contextSwitches', 0, 'min'],
  ['Load imbalance', 'loadImbalance', 0, 'min'],
]

const WINNERS = [['⏱️', 'Least waiting', 'averageWaiting', 'min'], ['⚡', 'Fastest response', 'averageResponse', 'min'], ['🏁', 'Finishes first', 'makespan', 'min'], ['🔁', 'Fewest switches', 'contextSwitches', 'min']]

function Winners({ runs }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {WINNERS.map(([icon, label, key, better], i) => {
        const best = Math[better](...runs.map((r) => r.result.metrics[key]))
        const names = runs.filter((r) => r.result.metrics[key] === best).map((r) => r.short)
        return (
          <motion.div key={key} className="glass lift p-4" initial={{ opacity: 0, rotateX: 90 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ delay: i * 0.12 }}>
            <p className="text-sm text-slate-400"><span aria-hidden="true">{icon}</span> {label}</p>
            <p className="gradient-text text-2xl font-bold">{names.length === runs.length ? 'All tie' : names.join(' · ')}</p>
          </motion.div>
        )
      })}
    </div>
  )
}

// All the charts share one clock, so the algorithms can be watched side by side.
function Race({ runs }) {
  const end = Math.max(...runs.map((r) => r.result.metrics.makespan))
  const { ref, time, playing, toggle, step } = useLoop(end, 500)
  return (
    <div ref={ref} className="space-y-4">
      <div className="glass flex flex-wrap items-center gap-2 p-3">
        <h2 className="mr-auto text-lg font-bold">🏎️ The race</h2>
        <button className="btn btn-primary" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
        <button className="btn" onClick={step}>Step</button>
        <span className="font-mono text-sm text-electric">t = {time} / {end}</span>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {runs.map((r) => (
          <Panel key={r.id} title={`${r.name}${time >= r.result.metrics.makespan ? ' ✅' : ''}`} className="min-w-0">
            <Gantt result={r.result} span={end} time={time} />
          </Panel>
        ))}
      </div>
    </div>
  )
}

export default function Compare() {
  const processes = useStore((s) => s.processes)
  const options = useStore((s) => s.options)
  const { errors, runs } = useMemo(() => {
    const check = validateInput(processes, options)
    if (check.errors.length) return { errors: check.errors, runs: [] }
    return { errors: [], runs: ALGORITHM_INFO.map((a) => ({ ...a, result: simulate(processes, { ...options, algorithm: a.id }) })) }
  }, [processes, options])

  return (
    <div className="space-y-4">
      <PageHeader title="Compare">The same workload run through every algorithm. Which result matters depends on what you need.</PageHeader>
      <Panel title="Shared settings" className="max-w-xl"><OptionsForm showAlgorithm={false} /></Panel>
      {errors.length > 0 ? <ErrorNotice errors={errors} /> : (
        <>
          <Winners runs={runs} />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {METRICS.map(([label, key, digits, better]) => (
              <MetricChart key={key} title={label} better={better} digits={digits} data={runs.map((r) => ({ name: r.short, value: r.result.metrics[key] }))} />
            ))}
          </div>
          <Panel title="Results">
            <div className="overflow-x-auto">
              <table className="data">
                <thead><tr><th>Metric</th>{runs.map((r) => <th key={r.id}>{r.short}</th>)}</tr></thead>
                <tbody>
                  {METRICS.map(([label, key, digits, better]) => {
                    const values = runs.map((r) => r.result.metrics[key])
                    const best = Math[better](...values)
                    const allSame = values.every((v) => v === values[0])
                    return (
                      <tr key={key}>
                        <th>{label}</th>
                        {values.map((v, i) => (
                          <td key={runs[i].id} className={!allSame && v === best ? 'text-done' : ''}>
                            {v.toFixed(digits)}{!allSame && v === best && ' ★'}
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-sm text-slate-500">★ marks the best value on this workload only.</p>
          </Panel>
          <Race runs={runs} />
        </>
      )}
    </div>
  )
}
