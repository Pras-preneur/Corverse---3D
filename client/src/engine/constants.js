export const ALGORITHMS = Object.freeze({
  FCFS: 'fcfs',
  SJF: 'sjf',
  RR: 'rr',
  PRIORITY: 'priority',
})

export const STATES = Object.freeze({
  NEW: 'new',
  READY: 'ready',
  RUNNING: 'running',
  COMPLETED: 'completed',
})

export const CORE_STATUS = Object.freeze({
  IDLE: 'idle',
  RUNNING: 'running',
  SWITCHING: 'switching',
})

export const MIN_CORES = 1
export const MAX_CORES = 16

// Upper bounds keep the per-time-unit timeline small enough for a browser.
export const LIMITS = Object.freeze({
  processes: 50,
  arrival: 1000,
  burst: 100,
  quantum: 100,
  switchOverhead: 10,
  agingInterval: 100,
  priority: 100,
})

export const DEFAULT_OPTIONS = Object.freeze({
  algorithm: ALGORITHMS.FCFS,
  cores: 2,
  quantum: 2,
  preemptive: false, // Priority only
  lowerIsHigher: true, // Priority only
  agingInterval: 0, // Priority only; 0 turns aging off
  switchOverhead: 0,
})
