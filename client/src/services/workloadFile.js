// Reads and writes workloads as JSON or CSV. Parsing validates with the engine.
import { validateInput } from '../engine/index.js'

const COLUMNS = ['pid', 'arrival', 'burst', 'priority']

export const toJson = (processes) =>
  JSON.stringify(processes.map((p) => Object.fromEntries(COLUMNS.map((c) => [c, p[c]]))), null, 2)

export const toCsv = (processes) =>
  [COLUMNS.join(','), ...processes.map((p) => COLUMNS.map((c) => p[c]).join(','))].join('\n')

function parseCsv(text) {
  const [header, ...lines] = text.split(/\r?\n/).filter((line) => line.trim())
  const names = header.split(',').map((h) => h.trim().toLowerCase())
  const missing = ['pid', 'arrival', 'burst'].filter((c) => !names.includes(c))
  if (missing.length) throw new Error(`CSV is missing the column(s): ${missing.join(', ')}.`)
  return lines.map((line) => {
    const cells = line.split(',').map((c) => c.trim())
    const row = Object.fromEntries(names.map((name, i) => [name, cells[i]]))
    const number = (value) => (value === undefined || value === '' ? undefined : Number(value))
    return { pid: row.pid, arrival: number(row.arrival), burst: number(row.burst), priority: number(row.priority) }
  })
}

export function parseWorkload(text) {
  const trimmed = text.trim()
  if (!trimmed) throw new Error('The file is empty.')
  let rows
  try {
    rows = /^[[{]/.test(trimmed) ? JSON.parse(trimmed) : parseCsv(trimmed)
  } catch (error) {
    throw new Error(error instanceof SyntaxError ? 'The file is not valid JSON.' : error.message)
  }
  const list = Array.isArray(rows) ? rows : rows?.processes
  const { errors, processes } = validateInput(list)
  if (errors.length) throw new Error(errors.join(' '))
  return processes
}
