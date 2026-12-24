// How each algorithm orders the ready queue.
import { ALGORITHMS } from './constants.js'

export const comparePid = (a, b) => a.localeCompare(b, 'en', { numeric: true })

export const byArrival = (a, b) => a.arrival - b.arrival || comparePid(a.pid, b.pid)

// Smaller rank means "runs first", whichever way the user reads priority numbers.
export const priorityRank = (task, settings) =>
  (settings.lowerIsHigher ? task.priority : -task.priority) - task.boost

export const effectivePriority = (task, settings) =>
  settings.lowerIsHigher ? task.priority - task.boost : task.priority + task.boost

// Returns the value an algorithm sorts on, or null when the queue order alone decides.
export function sortKey(task, settings) {
  if (settings.algorithm === ALGORITHMS.SJF) return task.burst
  if (settings.algorithm === ALGORITHMS.PRIORITY) return priorityRank(task, settings)
  return null
}

export function orderQueue(queue, settings) {
  if (settings.algorithm === ALGORITHMS.RR) return queue
  return queue.sort((a, b) => (sortKey(a, settings) ?? 0) - (sortKey(b, settings) ?? 0) || byArrival(a, b))
}

// The sentence fragment used in the event log to explain a dispatch.
export function dispatchReason(task, queue, settings) {
  if (queue.length === 1) return `${task.pid} is the only process in the ready queue`
  const tied = queue.some((other) => other !== task && sortKey(other, settings) === sortKey(task, settings))
  switch (settings.algorithm) {
    case ALGORITHMS.RR:
      return `${task.pid} is at the front of the ready queue`
    case ALGORITHMS.SJF:
      return tied
        ? `${task.pid} ties for the shortest burst and wins on arrival time, then PID`
        : `${task.pid} has the shortest burst in the ready queue`
    case ALGORITHMS.PRIORITY:
      return tied
        ? `${task.pid} ties for the highest priority and wins on arrival time, then PID`
        : `${task.pid} has the highest priority in the ready queue`
    default:
      return `${task.pid} has waited longest in arrival order`
  }
}
