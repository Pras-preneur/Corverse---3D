// The finished schedule's numbers, straight from the engine.
import { Panel } from './ui.jsx'

const COLUMNS = [['pid', 'PID'], ['arrival', 'Arrival'], ['burst', 'Burst'], ['completion', 'Completion'], ['turnaround', 'Turnaround'], ['waiting', 'Waiting'], ['response', 'Response']]

export default function FinalResult({ metrics }) {
  const summary = [
    ['Average waiting', metrics.averageWaiting.toFixed(2)],
    ['Average turnaround', metrics.averageTurnaround.toFixed(2)],
    ['Average response', metrics.averageResponse.toFixed(2)],
    ['Total time', metrics.makespan],
    ['CPU utilization', `${metrics.utilization.toFixed(1)}%`],
    ['Context switches', metrics.contextSwitches],
  ]
  return (
    <Panel title="Final result">
      <dl className="mb-4 grid grid-cols-2 gap-3 text-center md:grid-cols-3">
        {summary.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-ink/5 p-3">
            <dt className="text-xs text-slate-400">{label}</dt>
            <dd className="font-mono text-2xl text-electric">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="max-h-80 overflow-auto">
        <table className="data compact text-xs">
          <thead><tr>{COLUMNS.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead>
          <tbody>
            {metrics.processes.map((p) => <tr key={p.pid}>{COLUMNS.map(([key]) => <td key={key}>{p[key]}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-slate-500">Turnaround = completion − arrival. Waiting = turnaround − burst. Response = first start − arrival.</p>
    </Panel>
  )
}
