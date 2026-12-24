// Reshapes engine output for the charts. No calculations of its own beyond counting.
import { STATES } from '../../engine/index.js'

export const stateCounts = (result) =>
  result.snapshots.map((snapshot) => {
    const row = { time: snapshot.time, [STATES.NEW]: 0, [STATES.READY]: 0, [STATES.RUNNING]: 0, [STATES.COMPLETED]: 0 }
    for (const process of Object.values(snapshot.processes)) row[process.state] += 1
    return row
  })

// Keeps at most about `most` rows, always including the last one.
export function sample(rows, most = 400) {
  const every = Math.ceil(rows.length / most)
  return { every, rows: every <= 1 ? rows : rows.filter((_, i) => i % every === 0 || i === rows.length - 1) }
}

export const processTimes = (metrics) =>
  metrics.processes.map(({ pid, burst, waiting }) => ({ pid, executing: burst, waiting }))

export const coreTimes = (metrics) =>
  metrics.cores.map(({ id, busy, switching, idle }) => ({ core: `Core ${id}`, busy, switching, idle }))

// Round tick spacing (1, 2, 5, 10, ...) giving at most `most` intervals.
export function timeTicks(end, most = 12) {
  let step = 1
  for (let scale = 1; ; scale *= 10) {
    const found = [1, 2, 5].map((n) => n * scale).find((n) => end / n <= most)
    if (found) {
      step = found
      break
    }
  }
  return Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step)
}
