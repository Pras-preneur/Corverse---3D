import { LIMITS, MAX_CORES } from '../engine/index.js'
import { ALGORITHM_INFO } from '../content/algorithms.js'
import { useStore } from '../store/useStore.js'

function NumberField({ label, value, min, max, onChange }) {
  return (
    <label className="block text-sm text-slate-400">
      {label}
      <input
        type="number"
        className="field mt-1"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      />
    </label>
  )
}

export default function OptionsForm({ showAlgorithm = true }) {
  const options = useStore((s) => s.options)
  const set = useStore((s) => s.setOptions)
  const all = !showAlgorithm

  return (
    <div className="grid grid-cols-2 gap-3">
      {showAlgorithm && (
        <label className="col-span-2 block text-sm text-slate-400">
          Algorithm
          <select className="field mt-1" value={options.algorithm} onChange={(e) => set({ algorithm: e.target.value })}>
            {ALGORITHM_INFO.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
      )}
      <NumberField label="Cores" min={1} max={MAX_CORES} value={options.cores} onChange={(cores) => set({ cores })} />
      <NumberField label="Switch overhead" min={0} max={LIMITS.switchOverhead} value={options.switchOverhead} onChange={(switchOverhead) => set({ switchOverhead })} />
      {(all || options.algorithm === 'rr') && (
        <NumberField label="Quantum" min={1} max={LIMITS.quantum} value={options.quantum} onChange={(quantum) => set({ quantum })} />
      )}
      {(all || options.algorithm === 'priority') && (
        <>
          <NumberField label="Aging interval (0 = off)" min={0} max={LIMITS.agingInterval} value={options.agingInterval} onChange={(agingInterval) => set({ agingInterval })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={options.preemptive} onChange={(e) => set({ preemptive: e.target.checked })} />
            Preemptive priority
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={options.lowerIsHigher} onChange={(e) => set({ lowerIsHigher: e.target.checked })} />
            Lower number is higher priority
          </label>
        </>
      )}
    </div>
  )
}
