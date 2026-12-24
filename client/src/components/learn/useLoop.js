// A clock for small animations. It only runs while visible and playing,
// and starts paused for people who prefer reduced motion.
import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'

export function useLoop(end, interval = 900) {
  const ref = useRef(null)
  const visible = useInView(ref)
  const reduced = useReducedMotion()
  const [playing, setPlaying] = useState(!reduced)
  const [time, setTime] = useState(0)

  useEffect(() => {
    if (!playing || !visible) return undefined
    // Rest for two beats on the final state before starting over.
    const timer = setInterval(() => setTime((t) => (t >= end + 2 ? 0 : t + 1)), interval)
    return () => clearInterval(timer)
  }, [playing, visible, end, interval])

  return {
    ref,
    time: Math.min(time, end),
    playing,
    toggle: () => setPlaying((p) => !p),
    step: () => {
      setPlaying(false)
      setTime((t) => (t >= end ? 0 : t + 1))
    },
  }
}
