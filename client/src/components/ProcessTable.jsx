// The editable workload, shared by the Processes and Simulator pages.
import { motion } from 'framer-motion'
import { LIMITS, validateInput } from '../engine/index.js'
import { useStore } from '../store/useStore.js'
import { processColor } from './ui.jsx'

export const randomWorkload = () =>
  Array.from({ length: 6 }, (_, i) => ({ pid: `P${i + 1}`, arrival: i ? Math.floor(Math.random() * 8) : 0, burst: 1 + Math.floor(Math.random() * 9), priority: 1 + Math.floor(Math.random() * 5) }))

export default function ProcessTable() {
  const { processes, addProcess, updateProcess, removeProcess } = useStore()
  // Checking is enough here; no need to simulate on every keystroke.
  const { errors } = validateInput(processes)
  const number = (value) => (value === '' ? '' : Number(value))

  return (
    <>
      <div className="max-h-96 overflow-auto">
        <table className="data compact">
          <thead><tr><th>PID</th><th>Arrival</th><th>Burst</th><th>Priority</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {processes.map((p) => (
              <motion.tr key={p.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <td>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: processColor(p.pid, processes) }} />
                    <input className="field min-w-11" value={p.pid} maxLength={12} aria-label="PID" onChange={(e) => updateProcess(p.id, { pid: e.target.value })} />
                  </div>
                </td>
                {['arrival', 'burst', 'priority'].map((key) => (
                  <td key={key}>
                    <input type="number" min={key === 'burst' ? 1 : 0} max={LIMITS[key]} className="field min-w-11" value={p[key] ?? ''} aria-label={`${p.pid} ${key}`} onChange={(e) => updateProcess(p.id, { [key]: number(e.target.value) })} />
                  </td>
                ))}
                <td><button className="btn px-2 py-1" onClick={() => removeProcess(p.id)} aria-label={`Delete ${p.pid}`} title="Delete">✕</button></td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn mt-3" onClick={addProcess} disabled={processes.length >= LIMITS.processes}>Add process</button>
      {errors.length > 0 && <ul className="mt-3 list-inside list-disc text-sm text-ready" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
    </>
  )
}
