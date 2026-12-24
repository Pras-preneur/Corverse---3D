import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { useStore } from '../store/useStore.js'
import { ALGORITHM_INFO } from '../content/algorithms.js'
import { CoreTimeChart, ProcessTimeChart, StateChart } from '../components/charts/AnalyticsCharts.jsx'
import { useResult } from '../store/useResult.js'
import { ErrorNotice, PageHeader, Panel, Stat } from '../components/ui.jsx'

function Ring({ core }) {
  return (
    <div className="text-center">
      <svg viewBox="0 0 36 36" className="mx-auto h-24 w-24 -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.5" stroke="var(--chart-grid)" />
        <motion.circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.5" strokeLinecap="round" stroke="var(--color-electric)"
          initial={{ pathLength: 0 }} animate={{ pathLength: core.utilization / 100 }} transition={{ duration: 0.9 }} />
      </svg>
      <p className="font-mono text-lg">{core.utilization.toFixed(0)}%</p>
      <p className="text-xs text-slate-400">Core {core.id}</p>
    </div>
  )
}

export default function Analytics() {
  const { result, errors } = useResult()
  const name = result && ALGORITHM_INFO.find((a) => a.id === result.settings.algorithm).name
  const m = result?.metrics
  const algorithm = useStore((s) => s.options.algorithm)
  const setOptions = useStore((s) => s.setOptions)

  return (
    <div className="space-y-4">
      <PageHeader title="Analytics" actions={<Link to="/simulator" className="btn">Change settings</Link>}>
        {result ? `${name} on ${result.settings.cores} core(s), calculated from the engine’s timeline.` : 'Metrics for the current workload.'}
      </PageHeader>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Algorithm">
        {ALGORITHM_INFO.map((a) => (
          <button key={a.id} className={`btn ${a.id === algorithm ? 'btn-primary' : ''}`} onClick={() => setOptions({ algorithm: a.id })} aria-pressed={a.id === algorithm}>{a.short}</button>
        ))}
      </div>
      {!result ? <ErrorNotice errors={errors} /> : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Average waiting" value={m.averageWaiting} decimals={2} />
            <Stat label="Average turnaround" value={m.averageTurnaround} decimals={2} />
            <Stat label="Average response" value={m.averageResponse} decimals={2} />
            <Stat label="Utilization" value={m.utilization} decimals={1} suffix="%" />
            <Stat label="Makespan" value={m.makespan} />
            <Stat label="Context switches" value={m.contextSwitches} />
            <Stat label="Load imbalance" value={m.loadImbalance} />
            <Stat label="Processes" value={m.processes.length} />
          </div>
          <Panel title="Core utilization">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">{m.cores.map((c) => <Ring key={c.id} core={c} />)}</div>
          </Panel>
          <Panel title="Process states over time">
            <StateChart result={result} />
          </Panel>
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="Time per process" className="min-w-0"><ProcessTimeChart metrics={m} /></Panel>
            <Panel title="Workload per core" className="min-w-0"><CoreTimeChart metrics={m} /></Panel>
          </div>
          <Panel title="Per core">
            <div className="overflow-x-auto">
              <table className="data">
                <thead><tr><th>Core</th><th>Utilization</th><th>Busy</th><th>Switching</th><th>Idle</th><th>Switches</th></tr></thead>
                <tbody>
                  {m.cores.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>
                        {c.utilization.toFixed(1)}%
                      </td>
                      <td>{c.busy}</td><td>{c.switching}</td><td>{c.idle}</td><td>{c.contextSwitches}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Per process">
            <div className="overflow-x-auto">
              <table className="data">
                <thead><tr>{['PID', 'Arrival', 'Burst', 'First start', 'Completion', 'Turnaround', 'Waiting', 'Response'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>
                  {m.processes.map((p) => (
                    <tr key={p.pid}>
                      {['pid', 'arrival', 'burst', 'firstStart', 'completion', 'turnaround', 'waiting', 'response'].map((k) => <td key={k}>{p[k]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}
