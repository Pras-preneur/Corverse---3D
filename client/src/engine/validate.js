import { ALGORITHMS, DEFAULT_OPTIONS, LIMITS, MAX_CORES, MIN_CORES } from './constants.js'

const isWhole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max

export function validateInput(processes, options = {}) {
  const settings = { ...DEFAULT_OPTIONS, ...options }
  const errors = []
  const check = (ok, message) => {
    if (!ok) errors.push(message)
  }
  const range = (value, min, max, label) =>
    check(isWhole(value, min, max), `${label} must be a whole number from ${min} to ${max}.`)

  check(Object.values(ALGORITHMS).includes(settings.algorithm), `Unknown algorithm "${settings.algorithm}".`)
  range(settings.cores, MIN_CORES, MAX_CORES, 'Core count')
  range(settings.quantum, 1, LIMITS.quantum, 'Quantum')
  range(settings.switchOverhead, 0, LIMITS.switchOverhead, 'Switch overhead')
  range(settings.agingInterval, 0, LIMITS.agingInterval, 'Aging interval')

  if (!Array.isArray(processes) || processes.length === 0) {
    errors.push('Add at least one process.')
    return { errors, settings, processes: [] }
  }
  check(processes.length <= LIMITS.processes, `No more than ${LIMITS.processes} processes are allowed.`)

  const seen = new Set()
  const cleaned = processes.map((process, index) => {
    const pid = String(process?.pid ?? '').trim()
    const label = pid || `Process ${index + 1}`
    const priority = process?.priority ?? 1
    check(pid !== '', `Process ${index + 1} needs a PID.`)
    check(!seen.has(pid), `PID "${pid}" is used more than once.`)
    seen.add(pid)
    range(process?.arrival, 0, LIMITS.arrival, `${label}: arrival time`)
    range(process?.burst, 1, LIMITS.burst, `${label}: burst time`)
    range(priority, 0, LIMITS.priority, `${label}: priority`)
    return { pid, arrival: process?.arrival, burst: process?.burst, priority }
  })

  return { errors, settings, processes: cleaned }
}
