import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../services/api.js'
import { useStore } from '../store/useStore.js'
import { PageHeader, Panel } from '../components/ui.jsx'

const COMPARE_ROWS = [
  ['Average waiting', 'averageWaiting', 2],
  ['Average turnaround', 'averageTurnaround', 2],
  ['Average response', 'averageResponse', 2],
  ['Makespan', 'makespan', 0],
  ['Utilization %', 'utilization', 1],
  ['Context switches', 'contextSwitches', 0],
  ['Load imbalance', 'loadImbalance', 0],
]

function Row({ item, processCount, onOpen, onRename, onDelete, extra }) {
  const [name, setName] = useState(null)
  const [confirming, setConfirming] = useState(false)

  const rename = async (event) => {
    event.preventDefault()
    if (name.trim()) await onRename(name.trim())
    setName(null)
  }

  return (
    <Panel>
      {name === null ? <h3 className="text-lg font-bold">{item.name}</h3> : (
        <form onSubmit={rename} className="flex gap-2">
          <input autoFocus className="field" value={name} maxLength={80} aria-label="New name" onChange={(e) => setName(e.target.value)} />
          <button className="btn">Save</button>
          <button type="button" className="btn" onClick={() => setName(null)}>Cancel</button>
        </form>
      )}
      <p className="mt-1 text-sm text-slate-400">
        {item.options.algorithm.toUpperCase()} · {item.options.cores} core(s) · {processCount} processes · saved {new Date(item.createdAt).toLocaleString()}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" onClick={() => onOpen('')}>Open</button>
        <button className="btn" onClick={() => onOpen('?replay')}>Replay</button>
        <button className="btn" onClick={() => setName(item.name)}>Rename</button>
        {confirming ? (
          <>
            <button className="btn border-ready text-ready" onClick={onDelete}>Confirm delete</button>
            <button className="btn" onClick={() => setConfirming(false)}>Keep</button>
          </>
        ) : <button className="btn" onClick={() => setConfirming(true)}>Delete</button>}
        {extra}
      </div>
    </Panel>
  )
}

export default function History() {
  const navigate = useNavigate()
  const saved = useStore((s) => s.saved)
  const { applySimulation, renameSimulation, deleteSimulation } = useStore.getState()
  const [remote, setRemote] = useState(null) // null while loading or offline
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const [picked, setPicked] = useState([])
  const [compared, setCompared] = useState(null)
  const [search, setSearch] = useState('')
  const matches = (item) => item.name.toLowerCase().includes(search.trim().toLowerCase())

  const refresh = useCallback(async () => {
    try {
      setRemote(await api.list())
      setStatus('online')
    } catch (error) {
      setRemote(null)
      setStatus('offline')
      if (!error.offline) setMessage(error.message)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Runs a database action, shows any failure, then reloads the list.
  const act = async (work) => {
    setMessage('')
    try {
      await work()
    } catch (error) {
      setMessage(error.message)
    }
    setCompared(null)
    await refresh()
  }

  const compare = async () => {
    setMessage('')
    try {
      setCompared(await api.compare(picked))
    } catch (error) {
      setMessage(error.message)
      await refresh()
    }
  }

  const open = (simulation, query) => {
    applySimulation(simulation)
    navigate(`/simulator${query}`)
  }
  const openRemote = async (id, query) => {
    setMessage('')
    try {
      open(await api.get(id), query)
    } catch (error) {
      setMessage(error.message)
    }
  }
  const toggle = (id) => {
    setCompared(null)
    setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-6)))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="History">Your saved simulations: open, replay, rename, delete or compare them.</PageHeader>
      {(saved.length > 0 || remote?.length > 0) && <input className="field" type="search" placeholder="🔍 Search saved runs…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search saved runs" />}
      {message && <p className="text-sm text-ready" role="alert">{message}</p>}

      {status === 'loading' && <p className="text-slate-400">Checking the database…</p>}
      {status === 'offline' && (
        <Panel title="The database is offline">
          <p className="text-slate-400">The simulator still works, and new saves stay in this browser.</p>
          <button className="btn mt-3" onClick={refresh}>Try again</button>
        </Panel>
      )}

      {status === 'online' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">In the database</h2>
            <button className="btn" disabled={picked.length < 2} onClick={compare}>
              Compare selected ({picked.length})
            </button>
          </div>
          {compared && (
            <Panel title="Comparison of saved runs">
              <div className="overflow-x-auto">
                <table className="data">
                  <thead><tr><th>Metric</th>{compared.map((c) => <th key={c.id}>{c.name}</th>)}</tr></thead>
                  <tbody>
                    {COMPARE_ROWS.map(([label, key, digits]) => (
                      <tr key={key}><th>{label}</th>{compared.map((c) => <td key={c.id}>{c.results[key].toFixed(digits)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-sm text-slate-500">Runs with different workloads or core counts are not directly comparable.</p>
            </Panel>
          )}
          {remote.length === 0 && <p className="text-slate-400">Nothing in the database yet.</p>}
          <AnimatePresence initial={false}>
          {remote.filter(matches).map((item) => (
            <motion.div key={item.id} layout exit={{ opacity: 0, x: 80 }}>
            <Row
              item={item}
              processCount={item.processCount}
              onOpen={(query) => openRemote(item.id, query)}
              onRename={(name) => act(() => api.rename(item.id, name))}
              onDelete={() => {
                setPicked((ids) => ids.filter((x) => x !== item.id))
                return act(() => api.remove(item.id))
              }}
              extra={(
                <label className="ml-auto flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={picked.includes(item.id)} onChange={() => toggle(item.id)} />
                  Compare
                </label>
              )}
            />
            </motion.div>
          ))}
          </AnimatePresence>
        </>
      )}

      {saved.length > 0 && <h2 className="text-xl font-bold">In this browser</h2>}
      <AnimatePresence initial={false}>
      {saved.filter(matches).map((item) => (
        <motion.div key={item.id} layout exit={{ opacity: 0, x: 80 }}>
        <Row
          item={item}
          processCount={item.processes.length}
          onOpen={(query) => open(item, query)}
          onRename={(name) => renameSimulation(item.id, name)}
          onDelete={() => deleteSimulation(item.id)}
          extra={status === 'online' && (
            <button className="btn" onClick={() => act(async () => {
              await api.create(item.name.slice(0, 80), item)
              deleteSimulation(item.id)
            })}>
              Move to database
            </button>
          )}
        />
        </motion.div>
      ))}
      </AnimatePresence>

      {status !== 'loading' && saved.length === 0 && !remote?.length && (
        <Link to="/simulator" className="btn btn-primary">Open Simulator to save one</Link>
      )}
    </div>
  )
}
