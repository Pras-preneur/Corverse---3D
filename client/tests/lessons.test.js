// The lessons state facts and quiz answers; these check them against the engine.
import { describe, expect, it } from 'vitest'
import { simulate } from '../src/engine/index.js'
import { LESSONS } from '../src/content/lessons.js'
import { TOPICS } from '../src/content/topics.js'
import { column } from './helpers.js'

const results = (id) => LESSONS[id].runs.map((r) => simulate(r.processes, r.options))
const answer = (id, i) => LESSONS[id].quiz[i].options[LESSONS[id].quiz[i].answer]

describe('lessons', () => {
  it('cover every topic with an animation and a valid quiz', () => {
    expect(Object.keys(LESSONS)).toEqual(TOPICS.map((t) => t.id))
    for (const [id, lesson] of Object.entries(LESSONS)) {
      expect(results(id).length, id).toBeGreaterThan(0)
      for (const item of lesson.quiz) expect(item.options[item.answer], item.question).toBeDefined()
    }
  })

  it('matches the multi-core, queue and switching claims', () => {
    expect(results('multicore').map((r) => r.metrics.makespan)).toEqual([16, 4])
    expect(results('ready')[0].snapshots[0].ready).toHaveLength(2)
    const switched = simulate([{ pid: 'P1', arrival: 0, burst: 2 }, { pid: 'P2', arrival: 0, burst: 2 }], { cores: 1, switchOverhead: 1 })
    expect(`t = ${column(switched, 'completion').P2}`).toBe(answer('switch', 0))
  })

  it('matches the waiting-time answers', () => {
    expect(String(results('fcfs')[0].metrics.averageWaiting)).toBe(answer('fcfs', 0))
    expect(String(results('sjf')[0].metrics.averageWaiting)).toBe(answer('sjf', 0))
  })

  it('shows what the animation captions promise', () => {
    const [plain, preemptive] = results('preemption')
    expect(plain.events.some((e) => e.type === 'preempt')).toBe(false)
    expect(preemptive.events.some((e) => e.type === 'preempt' && e.time === 2)).toBe(true)
    const [without, aged] = results('priority')
    expect(column(aged, 'firstStart').LOW).toBeLessThan(column(without, 'firstStart').LOW)
    const [last, first] = results('balance')
    expect(last.metrics.loadImbalance).not.toBe(first.metrics.loadImbalance)
  })
})
