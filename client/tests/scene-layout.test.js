import { describe, expect, it } from 'vitest'
import { simulate } from '../src/engine/index.js'
import { SAMPLES } from '../src/content/samples.js'
import { boardLayout, completionOrder, placeProcesses } from '../src/scene/layout.js'

const many = Array.from({ length: 50 }, (_, i) => ({ pid: `P${i + 1}`, arrival: i % 7, burst: 1 + (i % 5) }))
const workloads = [...SAMPLES.map((s) => [s.name, s.processes]), ['50 processes', many]]

describe('3D board layout', () => {
  it.each([1, 2, 3, 4, 8, 16])('gives %i cores distinct positions', (count) => {
    const { cores } = boardLayout(count, 4)
    expect(new Set(cores.map(String)).size).toBe(count)
  })

  describe.each([1, 4, 16])('with %i cores', (cores) => {
    it.each(workloads)('places every process of "%s" once, in the zone matching its state', (_, processes) => {
      const result = simulate(processes, { algorithm: 'rr', cores, switchOverhead: 1 })
      const layout = boardLayout(cores, processes.length)
      const order = completionOrder(result.events)
      const zoneFor = { new: ['new'], ready: ['ready', 'core'], running: ['core'], completed: ['completed'] }

      for (const snapshot of result.snapshots) {
        const places = placeProcesses(layout, snapshot, result.processes, order)
        expect(Object.keys(places)).toHaveLength(processes.length)
        expect(new Set(Object.values(places).map((p) => String(p.position))).size).toBe(processes.length)
        for (const [pid, place] of Object.entries(places)) {
          expect(zoneFor[snapshot.processes[pid].state]).toContain(place.zone)
          expect(place.position[0]).toBeGreaterThan(layout.bounds.left)
          expect(place.position[0]).toBeLessThan(layout.bounds.right)
        }
      }
    })
  })
})
