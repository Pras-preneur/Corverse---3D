// Playback over a finished timeline. Pure functions: each returns a new state.
// `position` is fractional so animation can move smoothly between time units.
export const SPEEDS = Object.freeze([0.25, 0.5, 1, 2, 4])

export const createPlayback = (end) => ({ position: 0, end, speed: 1, status: 'ready' })

const clamp = (value, end) => Math.min(Math.max(value, 0), end)

const moveTo = (state, position) => {
  const next = clamp(position, state.end)
  const status = next === state.end ? 'finished' : state.status === 'playing' ? 'playing' : next === 0 ? 'ready' : 'paused'
  return { ...state, position: next, status }
}

export const play = (state) => (state.status === 'finished' ? state : { ...state, status: 'playing' })
export const pause = (state) => (state.status === 'playing' ? { ...state, status: 'paused' } : state)
export const resume = (state) => (state.status === 'paused' ? { ...state, status: 'playing' } : state)
export const restart = (state) => ({ ...state, position: 0, status: 'playing' })
export const reset = (state) => ({ ...state, position: 0, status: 'ready' })

export const seek = (state, position) => moveTo({ ...state, status: 'paused' }, position)
export const stepForward = (state) => seek(state, Math.floor(state.position) + 1)
export const stepBack = (state) => seek(state, Math.ceil(state.position) - 1)

export const setSpeed = (state, speed) => (SPEEDS.includes(speed) ? { ...state, speed } : state)

// One time unit lasts one second at 1x.
export const advance = (state, seconds) =>
  state.status === 'playing' ? moveTo(state, state.position + seconds * state.speed) : state

export const clockTime = (state) => Math.floor(state.position)
