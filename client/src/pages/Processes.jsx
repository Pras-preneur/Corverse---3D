import { useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import ProcessTable, { randomWorkload } from '../components/ProcessTable.jsx'
import { SAMPLES } from '../content/samples.js'
import { parseWorkload, toCsv, toJson } from '../services/workloadFile.js'
import { useStore } from '../store/useStore.js'
import { PageHeader, Panel, processColor } from '../components/ui.jsx'

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

// Each bar starts at the arrival time and is as long as the burst.
function Picture({ processes }) {
  const end = Math.max(1, ...processes.map((p) => (Number(p.arrival) || 0) + (Number(p.burst) || 0)))
  return (
    <div className="max-h-72 space-y-1.5 overflow-y-auto">
      <AnimatePresence initial={false}>
        {processes.map((p) => (
          <motion.div key={p.id} className="flex items-center gap-2" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <span className="w-14 shrink-0 truncate font-mono text-xs text-slate-400">{p.pid}</span>
            <span className="relative h-5 grow rounded bg-ink/5">
              <motion.span className="absolute inset-y-0 rounded" style={{ background: processColor(p.pid, processes) }} initial={{ width: 0 }}
                animate={{ left: `${((Number(p.arrival) || 0) / end) * 100}%`, width: `${((Number(p.burst) || 0) / end) * 100}%` }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
      <p className="flex justify-between pl-16 font-mono text-xs text-slate-500"><span>0</span><span>t = {end}</span></p>
    </div>
  )
}

export default function Processes() {
  const { processes, setProcesses } = useStore()
  const [importError, setImportError] = useState('')

  const onImport = async (event) => {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    try {
      setProcesses(parseWorkload(await file.text()))
      setImportError('')
    } catch (error) {
      setImportError(error.message)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader title="Processes" actions={<Link to="/simulator" className="btn btn-primary">Run in Simulator</Link>}>
        Build the workload that the Simulator, Compare and Analytics pages use.
      </PageHeader>

      <Panel title="Sample sets">
        <div className="grid gap-3 sm:grid-cols-2">
          {SAMPLES.map((s) => (
            <button key={s.id} className="glass lift cursor-pointer p-3 text-left" onClick={() => setProcesses(s.processes)}>
              <span className="font-semibold">{s.name}</span>
              <span className="block text-sm text-slate-400">{s.note}</span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="Live picture: when each process arrives and how long it needs">
        <Picture processes={processes} />
        <button className="btn mt-3" onClick={() => setProcesses(randomWorkload())}>🎲 Random workload</button>
      </Panel>

      <Panel title={`Workload (${processes.length})`}>
        <ProcessTable />
      </Panel>

      <Panel title="Import and export">
        <div className="flex flex-wrap items-center gap-2">
          <label className="btn">
            Import JSON or CSV
            <input type="file" accept=".json,.csv,text/csv,application/json" className="sr-only" onChange={onImport} />
          </label>
          <button className="btn" onClick={() => download('workload.json', toJson(processes), 'application/json')}>Export JSON</button>
          <button className="btn" onClick={() => download('workload.csv', toCsv(processes), 'text/csv')}>Export CSV</button>
        </div>
        {importError && <p className="mt-3 text-sm text-ready" role="alert">{importError}</p>}
      </Panel>
    </div>
  )
}
