// Section 10 of docs/SPEC.md: 2 cores, no switch overhead.
import { describe, expect, it } from 'vitest'
import { simulate } from '../src/engine/index.js'
import { column, make } from './helpers.js'

const workload = make([['P1', 0, 5], ['P2', 1, 3], ['P3', 2, 8], ['P4', 3, 2]])

describe('acceptance table', () => {
  it.each([
    ['FCFS', { algorithm: 'fcfs' }, [5, 4, 12, 7], 1, 5.5, 1, 75],
    ['SJF', { algorithm: 'sjf' }, [5, 4, 13, 6], 1, 5.5, 1, 69.2],
    ['Round Robin q=2', { algorithm: 'rr', quantum: 2 }, [7, 6, 12, 6], 1.75, 6.25, 0.25, 75],
  ])('%s', (_, options, completion, waiting, turnaround, response, utilization) => {
    const result = simulate(workload, { cores: 2, ...options })
    expect(Object.values(column(result, 'completion'))).toEqual(completion)
    expect(result.metrics.averageWaiting).toBeCloseTo(waiting, 2)
    expect(result.metrics.averageTurnaround).toBeCloseTo(turnaround, 2)
    expect(result.metrics.averageResponse).toBeCloseTo(response, 2)
    expect(result.metrics.utilization).toBeCloseTo(utilization, 1)
  })

  it('explains a dispatch in plain language', () => {
    const result = simulate(workload, { cores: 2, algorithm: 'sjf' })
    expect(result.events.map((e) => e.message)).toContain(
      't=4: Core 2 is free. P4 has the shortest burst in the ready queue, so it is dispatched.',
    )
  })
})
