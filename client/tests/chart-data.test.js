import { describe, expect, it } from 'vitest'
import { simulate } from '../src/engine/index.js'
import { SAMPLES } from '../src/content/samples.js'
import { coreTimes, processTimes, stateCounts, timeTicks } from '../src/components/charts/data.js'

describe.each(SAMPLES)('chart data for "$name"', ({ processes }) => {
  const result = simulate(processes, { algorithm: 'rr', cores: 2, switchOverhead: 1 })

  it('counts every process in exactly one state at each time', () => {
    const rows = stateCounts(result)
    for (const r of rows) expect(r.new + r.ready + r.running + r.completed).toBe(processes.length)
    expect(rows.at(-1).completed).toBe(processes.length)
  })

  it('adds up to turnaround per process and makespan per core', () => {
    const turnaround = result.metrics.processes.map((p) => p.turnaround)
    expect(processTimes(result.metrics).map((p) => p.executing + p.waiting)).toEqual(turnaround)
    for (const c of coreTimes(result.metrics)) expect(c.busy + c.switching + c.idle).toBe(result.metrics.makespan)
  })
})

describe('time ticks', () => {
  it.each([[1, [0, 1]], [12, 13], [26, 6], [1000, 11], [5000, 11]])('stays readable up to %i', (end, expected) => {
    const ticks = timeTicks(end)
    if (Array.isArray(expected)) expect(ticks).toEqual(expected)
    else expect(ticks).toHaveLength(expected)
    expect(ticks.at(-1)).toBeLessThanOrEqual(end)
  })
})

describe('long runs', () => {
  it('are sampled but keep the final state', async () => {
    const { sample } = await import('../src/components/charts/data.js')
    const rows = Array.from({ length: 1001 }, (_, i) => i)
    const sampled = sample(rows)
    expect(sampled.every).toBe(3)
    expect(sampled.rows.length).toBeLessThanOrEqual(402)
    expect(sampled.rows.at(-1)).toBe(1000)
    expect(sample([1, 2, 3])).toEqual({ every: 1, rows: [1, 2, 3] })
  })

  it('share unchanged process records between snapshots', () => {
    const { snapshots } = simulate([{ pid: 'A', arrival: 0, burst: 3 }, { pid: 'B', arrival: 0, burst: 3 }], { cores: 1 })
    expect(snapshots[1].processes.B).toBe(snapshots[0].processes.B)
    expect(snapshots[1].processes.A).not.toBe(snapshots[0].processes.A)
  })
})
