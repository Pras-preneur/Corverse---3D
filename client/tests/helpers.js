export const make = (rows) => rows.map(([pid, arrival, burst, priority]) => ({ pid, arrival, burst, priority }))

export const column = (result, key) => Object.fromEntries(result.metrics.processes.map((p) => [p.pid, p[key]]))

export const bars = (result, core = 1) =>
  result.segments.filter((s) => s.core === core && s.type === 'running').map((s) => [s.pid, s.start, s.end])
