import { useMemo } from 'react'
import { simulate } from '../engine/index.js'
import { useStore } from './useStore.js'

// The store replaces these objects when they change, so identity is enough.
let cache = {}

function run(processes, options) {
  if (cache.processes !== processes || cache.options !== options) {
    let value
    try {
      value = { result: simulate(processes, options), errors: [] }
    } catch (error) {
      value = { result: null, errors: error.errors ?? [error.message] }
    }
    cache = { processes, options, value }
  }
  return cache.value
}

// Runs the engine for the current workload.
export function useResult() {
  const processes = useStore((s) => s.processes)
  const options = useStore((s) => s.options)
  return useMemo(() => run(processes, options), [processes, options])
}
