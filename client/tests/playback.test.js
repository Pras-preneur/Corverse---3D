import { describe, expect, it } from 'vitest'
import { playback as pb } from '../src/engine/index.js'

const start = () => pb.createPlayback(10)

describe('playback', () => {
  it('plays, pauses and resumes from the same position', () => {
    let state = pb.advance(pb.play(start()), 2.5)
    state = pb.pause(state)
    expect(pb.advance(state, 5)).toBe(state)
    state = pb.advance(pb.resume(state), 1)
    expect(state).toMatchObject({ position: 3.5, status: 'playing' })
    expect(pb.clockTime(state)).toBe(3)
  })

  it('restarts from zero and keeps playing, while reset stops', () => {
    const state = pb.advance(pb.play(start()), 4)
    expect(pb.restart(state)).toMatchObject({ position: 0, status: 'playing' })
    expect(pb.reset(state)).toMatchObject({ position: 0, status: 'ready' })
  })

  it('steps whole units in both directions within bounds', () => {
    const middle = pb.seek(start(), 3.5)
    expect(pb.stepForward(middle).position).toBe(4)
    expect(pb.stepBack(middle).position).toBe(3)
    expect(pb.stepBack(start()).position).toBe(0)
    expect(pb.stepForward(pb.seek(start(), 10)).position).toBe(10)
  })

  it('applies speed and finishes at the end', () => {
    const fast = pb.setSpeed(start(), 4)
    expect(pb.advance(pb.play(fast), 1).position).toBe(4)
    expect(pb.advance(pb.play(fast), 99)).toMatchObject({ position: 10, status: 'finished' })
    expect(pb.setSpeed(start(), 3).speed).toBe(1)
  })
})
