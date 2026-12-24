import { describe, expect, it } from 'vitest'
import { parseWorkload, toCsv, toJson } from '../src/services/workloadFile.js'
import { SAMPLES } from '../src/content/samples.js'
import { simulate } from '../src/engine/index.js'

describe('workload files', () => {
  const { processes } = SAMPLES[0]

  it('round-trips through JSON and CSV', () => {
    expect(parseWorkload(toJson(processes))).toEqual(processes)
    expect(parseWorkload(toCsv(processes))).toEqual(processes)
  })

  it('defaults a missing priority to 1', () => {
    expect(parseWorkload('pid,arrival,burst\nA,0,2')[0].priority).toBe(1)
  })

  it.each(['', '{oops', 'name,time\na,1', 'pid,arrival,burst\nA,0,0', '[]'])('rejects %j', (text) => {
    expect(() => parseWorkload(text)).toThrow()
  })

  it.each(SAMPLES)('sample "$name" runs', (sample) => {
    expect(() => simulate(sample.processes)).not.toThrow()
  })
})
