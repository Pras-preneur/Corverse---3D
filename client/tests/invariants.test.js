// Rules that must hold for any workload, checked on seeded random ones.
import { describe, expect, it } from 'vitest'
import { simulate } from '../src/engine/index.js'
import { column } from './helpers.js'

function randomSource(seed) {
  let state = seed
  return (min, max) => {
    state = (state * 48271) % 2147483647
    return min + (state % (max - min + 1))
  }
}

function randomCase(seed) {
  const int = randomSource(seed)
  const processes = Array.from({ length: int(1, 12) }, (_, i) => ({
    pid: `P${i + 1}`,
    arrival: int(0, 15),
    burst: int(1, 9),
    priority: int(1, 5),
  }))
  const options = {
    cores: int(1, 6),
    quantum: int(1, 4),
    switchOverhead: int(0, 2),
    agingInterval: int(0, 3),
    lowerIsHigher: int(0, 1) === 1,
  }
  return { processes, options }
}

const variants = [
  { algorithm: 'fcfs' },
  { algorithm: 'sjf' },
  { algorithm: 'rr' },
  { algorithm: 'priority', preemptive: false },
  { algorithm: 'priority', preemptive: true },
]

describe.each(variants)('invariants: %o', (variant) => {
  it('hold on 300 random workloads', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const { processes, options } = randomCase(seed)
      const result = simulate(processes, { ...options, ...variant })
      const { snapshots, metrics, segments } = result
      const where = `seed ${seed}`

      expect(snapshots.length, where).toBe(metrics.makespan + 1)
      for (const snapshot of snapshots.slice(0, -1)) {
        const assigned = snapshot.cores.map((c) => c.pid).filter(Boolean)
        expect(new Set(assigned).size, where).toBe(assigned.length)
        expect(snapshot.ready.filter((pid) => assigned.includes(pid)), where).toEqual([])
        if (snapshot.ready.length) expect(assigned.length, where).toBe(options.cores)
      }

      for (const p of processes) {
        const executed = segments
          .filter((s) => s.pid === p.pid && s.type === 'running')
          .reduce((sum, s) => sum + s.end - s.start, 0)
        expect(executed, where).toBe(p.burst)
      }
      for (const row of metrics.processes) {
        expect(row.response, where).toBeGreaterThanOrEqual(0)
        expect(row.waiting, where).toBeGreaterThanOrEqual(row.response)
      }
      for (const core of metrics.cores) expect(core.idle, where).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('FCFS against an independent calculation', () => {
  it('matches on 300 random workloads', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const { processes, options } = randomCase(seed)
      const freeAt = Array(options.cores).fill(0)
      const expected = {}
      for (const p of [...processes].sort((a, b) => a.arrival - b.arrival)) {
        const core = freeAt.indexOf(Math.min(...freeAt))
        freeAt[core] = Math.max(freeAt[core], p.arrival) + p.burst
        expected[p.pid] = freeAt[core]
      }
      const result = simulate(processes, { cores: options.cores, algorithm: 'fcfs' })
      expect(column(result, 'completion'), `seed ${seed}`).toEqual(expected)
    }
  })
})
