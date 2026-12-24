// Steps the machine one time unit at a time and records what happened.
// At each time t the order is: completions, arrivals, aging, preemption, dispatch.
// The snapshot for t then describes the interval [t, t + 1).
import { ALGORITHMS, CORE_STATUS, STATES } from './constants.js'
import { validateInput } from './validate.js'
import { byArrival, dispatchReason, effectivePriority, orderQueue, priorityRank } from './policies.js'
import { buildSegments, computeMetrics } from './metrics.js'

export function simulate(inputProcesses, options = {}) {
  const { errors, settings, processes } = validateInput(inputProcesses, options)
  if (errors.length) {
    const error = new Error(errors.join(' '))
    error.errors = errors
    throw error
  }

  const { algorithm, switchOverhead, agingInterval } = settings
  const isRR = algorithm === ALGORITHMS.RR
  const isPriority = algorithm === ALGORITHMS.PRIORITY

  const tasks = processes
    .map((p) => ({
      ...p,
      state: STATES.NEW,
      remaining: p.burst,
      core: null,
      firstStart: null,
      completion: null,
      boost: 0, // levels gained through aging
      waited: 0, // time units spent in the queue since last joining it
    }))
    .sort(byArrival)

  const cores = Array.from({ length: settings.cores }, (_, i) => ({
    id: i + 1,
    task: null,
    lastPid: null,
    switchLeft: 0,
    ran: 0, // units executed since this dispatch
    slice: 0, // units used of the current quantum
    busy: 0,
    switching: 0,
    switches: 0,
  }))

  const queue = []
  const events = []
  const snapshots = []
  const previous = new Map()
  // Reuse the last record when unchanged, which saves a lot of memory on long runs.
  const record = (t) => {
    const last = previous.get(t.pid)
    const priority = effectivePriority(t, settings)
    if (last && last.state === t.state && last.remaining === t.remaining && last.core === t.core && last.priority === priority) return last
    const next = { state: t.state, remaining: t.remaining, core: t.core, priority }
    previous.set(t.pid, next)
    return next
  }
  let time = 0
  let done = 0

  const log = (type, text, extra = {}) => {
    events.push({ time, type, ...extra, message: `t=${time}: ${text}` })
  }

  const release = (core) => {
    const { task } = core
    core.task = null
    core.switchLeft = 0
    core.ran = 0
    core.slice = 0
    task.core = null
    return task
  }

  const requeue = (task) => {
    task.state = STATES.READY
    task.boost = 0
    task.waited = 0
    queue.push(task)
  }

  const dispatch = (core) => {
    orderQueue(queue, settings)
    const task = queue[0]
    const reason = dispatchReason(task, queue, settings)
    queue.shift()

    const needsSwitch = core.lastPid !== null && core.lastPid !== task.pid
    core.task = task
    core.ran = 0
    core.slice = 0
    core.switchLeft = needsSwitch ? switchOverhead : 0
    task.core = core.id

    log('dispatch', `Core ${core.id} is free. ${reason}, so it is dispatched.`, { pid: task.pid, core: core.id })
    if (needsSwitch) {
      core.switches += 1
      const cost = switchOverhead ? ` It takes ${switchOverhead} time unit(s).` : ''
      log('switch', `Core ${core.id} switches context from ${core.lastPid} to ${task.pid}.${cost}`, {
        pid: task.pid,
        core: core.id,
      })
    }
    core.lastPid = task.pid
  }

  const wasBusy = cores.map(() => false)

  while (done < tasks.length) {
    // 1. Completions
    for (const core of cores) {
      if (!core.task || core.task.remaining > 0) continue
      const task = release(core)
      task.state = STATES.COMPLETED
      task.completion = time
      done += 1
      log('complete', `${task.pid} finishes on Core ${core.id}.`, { pid: task.pid, core: core.id })
    }

    // 2. Arrivals (tasks are pre-sorted, so ties join in PID order)
    for (const task of tasks) {
      if (task.arrival !== time) continue
      task.state = STATES.READY
      queue.push(task)
      log('arrive', `${task.pid} arrives and joins the ready queue.`, { pid: task.pid })
    }

    // 3. Aging
    if (isPriority && agingInterval > 0) {
      for (const task of queue) {
        if (task.waited === 0 || task.waited % agingInterval !== 0) continue
        task.boost += 1
        log('age', `${task.pid} has waited ${task.waited} units, so aging raises it to priority ${effectivePriority(task, settings)}.`, { pid: task.pid })
      }
    }

    // 4a. Round Robin quantum expiry. The waiting check is made once, so that
    // cores expiring together are treated alike and rejoin in core ID order.
    if (isRR) {
      const expired = cores.filter((c) => c.task && c.slice >= settings.quantum)
      const someoneWaiting = queue.length > 0
      for (const core of expired) {
        const { pid } = core.task
        if (!someoneWaiting) {
          core.slice = 0
          log('continue', `${pid} used its quantum on Core ${core.id}, but nothing is waiting, so it continues.`, { pid, core: core.id })
          continue
        }
        requeue(release(core))
        log('preempt', `${pid} used its quantum on Core ${core.id} and returns to the back of the ready queue.`, { pid, core: core.id })
      }
    }

    // 5. Fill free cores, lowest ID first
    for (const core of cores) {
      if (!core.task && queue.length) dispatch(core)
    }

    // 4b. Priority preemption, once no core is free. A process must execute at
    // least one unit before it can be preempted, which guarantees progress.
    if (isPriority && settings.preemptive) {
      for (;;) {
        if (!queue.length) break
        orderQueue(queue, settings)
        const best = queue[0]
        const victim = cores
          .filter((c) => c.task && c.ran > 0 && priorityRank(best, settings) < priorityRank(c.task, settings))
          .sort((a, b) => priorityRank(b.task, settings) - priorityRank(a.task, settings) || byArrival(b.task, a.task))[0]
        if (!victim) break
        const loser = victim.task
        log('preempt', `${best.pid} (priority ${effectivePriority(best, settings)}) outranks ${loser.pid} (priority ${effectivePriority(loser, settings)}) on Core ${victim.id}, so ${loser.pid} returns to the ready queue.`, { pid: loser.pid, core: victim.id })
        release(victim)
        dispatch(victim)
        requeue(loser)
      }
    }

    orderQueue(queue, settings)

    // Note cores that have just run out of work
    cores.forEach((core, i) => {
      if (!core.task && done < tasks.length && (time === 0 || wasBusy[i])) {
        log('idle', `Core ${core.id} is idle because the ready queue is empty.`, { core: core.id })
      }
      wasBusy[i] = Boolean(core.task)
    })

    // Mark who executes during this unit
    for (const core of cores) {
      if (!core.task) continue
      const executing = core.switchLeft === 0
      core.task.state = executing ? STATES.RUNNING : STATES.READY
      if (executing && core.task.firstStart === null) core.task.firstStart = time
    }

    snapshots.push({
      time,
      cores: cores.map((c) => ({
        id: c.id,
        pid: c.task?.pid ?? null,
        status: !c.task ? CORE_STATUS.IDLE : c.switchLeft > 0 ? CORE_STATUS.SWITCHING : CORE_STATUS.RUNNING,
      })),
      ready: queue.map((t) => t.pid),
      processes: Object.fromEntries(tasks.map((t) => [t.pid, record(t)])),
    })

    if (done === tasks.length) break

    // Advance one time unit
    for (const core of cores) {
      if (!core.task) continue
      if (core.switchLeft > 0) {
        core.switchLeft -= 1
        core.switching += 1
      } else {
        core.task.remaining -= 1
        core.ran += 1
        core.slice += 1
        core.busy += 1
      }
    }
    for (const task of queue) task.waited += 1
    time += 1
  }

  const segments = buildSegments(snapshots)
  return {
    settings,
    processes: processes.map((p) => ({ ...p })),
    snapshots,
    events,
    segments,
    metrics: computeMetrics(tasks, cores, time),
  }
}
