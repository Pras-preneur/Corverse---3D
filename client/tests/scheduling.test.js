import { describe, expect, it } from 'vitest'
import { simulate } from '../src/engine/index.js'
import { bars, column, make } from './helpers.js'

describe('edge cases', () => {
  it('runs a single process', () => {
    const { metrics } = simulate(make([['P1', 0, 4]]), { cores: 2 })
    expect(metrics.makespan).toBe(4)
    expect(metrics.utilization).toBe(50)
    expect(metrics.loadImbalance).toBe(4)
    expect(metrics.cores[1]).toMatchObject({ busy: 0, idle: 4, utilization: 0 })
  })

  it('orders simultaneous arrivals by PID, with P2 before P10', () => {
    const result = simulate(make([['P10', 0, 2], ['P2', 0, 2], ['P1', 0, 2]]), { cores: 2 })
    expect(column(result, 'firstStart')).toEqual({ P1: 0, P2: 0, P10: 2 })
    expect(result.snapshots[0].cores.map((c) => c.pid)).toEqual(['P1', 'P2'])
  })

  it('handles idle gaps, including a late first arrival', () => {
    const result = simulate(make([['P1', 3, 2], ['P2', 8, 3]]), { cores: 1 })
    expect(column(result, 'completion')).toEqual({ P1: 5, P2: 11 })
    expect(result.metrics.cores[0]).toMatchObject({ busy: 5, idle: 6 })
    expect(result.snapshots[0].cores[0].status).toBe('idle')
  })

  it('leaves spare cores idle', () => {
    const { metrics } = simulate(make([['P1', 0, 3], ['P2', 0, 3]]), { cores: 8 })
    expect(metrics.makespan).toBe(3)
    expect(metrics.cores.filter((c) => c.busy === 0)).toHaveLength(6)
    expect(metrics.utilization).toBe(25)
  })
})

describe('Round Robin', () => {
  it('queues an arrival ahead of a process preempted at the same time', () => {
    const result = simulate(make([['P1', 0, 4], ['P2', 2, 2]]), { algorithm: 'rr', cores: 1, quantum: 2 })
    expect(bars(result)).toEqual([['P1', 0, 2], ['P2', 2, 4], ['P1', 4, 6]])
  })

  it('rejoins simultaneous preemptions in core ID order', () => {
    const result = simulate(make([['P1', 0, 4], ['P2', 0, 4], ['P3', 0, 2]]), { algorithm: 'rr', cores: 2, quantum: 2 })
    expect(bars(result, 1)).toEqual([['P1', 0, 2], ['P3', 2, 4], ['P2', 4, 6]])
    expect(bars(result, 2)).toEqual([['P2', 0, 2], ['P1', 2, 4]])
    expect(result.metrics.contextSwitches).toBe(3)
  })

  it('continues without a context switch when nothing is waiting', () => {
    const result = simulate(make([['P1', 0, 7]]), { algorithm: 'rr', cores: 1, quantum: 2, switchOverhead: 1 })
    expect(bars(result)).toEqual([['P1', 0, 7]])
    expect(result.metrics.contextSwitches).toBe(0)
    expect(result.events.some((e) => e.type === 'preempt')).toBe(false)
  })
})

describe('Priority', () => {
  const workload = make([['P1', 0, 5, 3], ['P2', 1, 2, 1], ['P3', 2, 1, 2]])
  const run = (options) => simulate(workload, { algorithm: 'priority', cores: 1, ...options })

  it('does not interrupt in non-preemptive mode', () => {
    expect(bars(run())).toEqual([['P1', 0, 5], ['P2', 5, 7], ['P3', 7, 8]])
  })

  it('interrupts in preemptive mode', () => {
    expect(bars(run({ preemptive: true }))).toEqual([['P1', 0, 1], ['P2', 1, 3], ['P3', 3, 4], ['P1', 4, 8]])
  })

  it('can treat a higher number as higher priority', () => {
    expect(bars(run({ lowerIsHigher: false }))).toEqual([['P1', 0, 5], ['P3', 5, 6], ['P2', 6, 8]])
  })

  it('breaks equal priorities by arrival then PID and never preempts on a tie', () => {
    const result = simulate(make([['P2', 0, 2, 1], ['P1', 0, 2, 1], ['P0', 1, 2, 1]]), {
      algorithm: 'priority',
      cores: 1,
      preemptive: true,
    })
    expect(bars(result)).toEqual([['P1', 0, 2], ['P2', 2, 4], ['P0', 4, 6]])
  })

  it('preempts the lowest priority core when several are running', () => {
    const result = simulate(make([['A', 0, 5, 2], ['B', 0, 5, 4], ['C', 1, 2, 1]]), {
      algorithm: 'priority',
      cores: 2,
      preemptive: true,
    })
    expect(bars(result, 1)).toEqual([['A', 0, 5]])
    expect(bars(result, 2)).toEqual([['B', 0, 1], ['C', 1, 3], ['B', 3, 7]])
  })

  it('uses aging to stop starvation', () => {
    const starving = make([['LOW', 0, 2, 5], ['H0', 0, 2, 2], ['H1', 2, 2, 2], ['H2', 4, 2, 2], ['H3', 6, 2, 2]])
    const options = { algorithm: 'priority', cores: 1 }
    expect(column(simulate(starving, options), 'firstStart').LOW).toBe(8)
    const aged = simulate(starving, { ...options, agingInterval: 1 })
    expect(column(aged, 'firstStart').LOW).toBe(4)
    expect(aged.events.some((e) => e.type === 'age')).toBe(true)
  })

  it('lets an aged process preempt', () => {
    const result = simulate(make([['P1', 0, 8, 2], ['P2', 0, 2, 4]]), {
      algorithm: 'priority',
      cores: 1,
      preemptive: true,
      agingInterval: 2,
    })
    expect(bars(result)).toEqual([['P1', 0, 6], ['P2', 6, 8], ['P1', 8, 10]])
  })

  it('still makes progress when switching costs more than the aging interval', () => {
    const result = simulate(make([['A', 0, 6, 1], ['B', 0, 6, 2], ['C', 0, 6, 3]]), {
      algorithm: 'priority',
      cores: 1,
      preemptive: true,
      agingInterval: 1,
      switchOverhead: 10,
    })
    expect(result.snapshots.at(-1).processes).toMatchObject({ A: { state: 'completed' }, C: { state: 'completed' } })
  })
})

describe('switch overhead', () => {
  it('costs time between different processes but not on first load', () => {
    const result = simulate(make([['P1', 0, 2], ['P2', 0, 2]]), { cores: 1, switchOverhead: 1 })
    expect(column(result, 'completion')).toEqual({ P1: 2, P2: 5 })
    expect(column(result, 'waiting').P2).toBe(3)
    expect(column(result, 'response').P2).toBe(3)
    expect(result.metrics.utilization).toBe(80)
    expect(result.metrics.cores[0]).toMatchObject({ busy: 4, switching: 1, idle: 0, contextSwitches: 1 })
    expect(result.snapshots[2].cores[0].status).toBe('switching')
    expect(result.snapshots[2].processes.P2.state).toBe('ready')
  })
})

describe('input validation', () => {
  const ok = make([['P1', 0, 2]])
  it.each([
    ['no processes', [], {}],
    ['duplicate PID', make([['P1', 0, 2], ['P1', 1, 2]]), {}],
    ['zero burst', make([['P1', 0, 0]]), {}],
    ['negative arrival', make([['P1', -1, 2]]), {}],
    ['fractional burst', make([['P1', 0, 1.5]]), {}],
    ['blank PID', make([['', 0, 2]]), {}],
    ['zero quantum', ok, { quantum: 0 }],
    ['no cores', ok, { cores: 0 }],
    ['too many cores', ok, { cores: 17 }],
    ['unknown algorithm', ok, { algorithm: 'magic' }],
  ])('rejects %s', (_, processes, options) => {
    expect(() => simulate(processes, options)).toThrow()
  })

  it('does not modify the caller input and is deterministic', () => {
    const input = make([['P2', 1, 3], ['P1', 0, 2]])
    const copy = structuredClone(input)
    expect(simulate(input)).toEqual(simulate(input))
    expect(input).toEqual(copy)
  })
})
