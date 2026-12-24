import { CORE_STATUS } from './constants.js'
import { comparePid } from './policies.js'

const average = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0) / rows.length
const percent = (part, whole) => (whole ? (part / whole) * 100 : 0)

// Merges consecutive time units into Gantt bars.
export function buildSegments(snapshots) {
  const segments = []
  const open = new Map()
  for (const { time, cores } of snapshots.slice(0, -1)) {
    for (const { id, pid, status } of cores) {
      if (status === CORE_STATUS.IDLE) {
        open.delete(id)
        continue
      }
      const last = open.get(id)
      if (last && last.pid === pid && last.type === status) {
        last.end = time + 1
      } else {
        const segment = { core: id, pid, type: status, start: time, end: time + 1 }
        segments.push(segment)
        open.set(id, segment)
      }
    }
  }
  return segments
}

export function computeMetrics(tasks, cores, makespan) {
  const processes = tasks
    .map((t) => {
      const turnaround = t.completion - t.arrival
      return {
        pid: t.pid,
        arrival: t.arrival,
        burst: t.burst,
        firstStart: t.firstStart,
        completion: t.completion,
        turnaround,
        waiting: turnaround - t.burst,
        response: t.firstStart - t.arrival,
      }
    })
    .sort((a, b) => comparePid(a.pid, b.pid))

  const perCore = cores.map((c) => ({
    id: c.id,
    busy: c.busy,
    switching: c.switching,
    idle: makespan - c.busy - c.switching,
    utilization: percent(c.busy, makespan),
    contextSwitches: c.switches,
  }))
  const busy = perCore.map((c) => c.busy)

  return {
    processes,
    cores: perCore,
    averageWaiting: average(processes, 'waiting'),
    averageTurnaround: average(processes, 'turnaround'),
    averageResponse: average(processes, 'response'),
    makespan,
    utilization: percent(busy.reduce((a, b) => a + b, 0), cores.length * makespan),
    contextSwitches: perCore.reduce((sum, c) => sum + c.contextSwitches, 0),
    loadImbalance: Math.max(...busy) - Math.min(...busy),
  }
}
