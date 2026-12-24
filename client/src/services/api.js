// Calls to the Express API. `error.offline` marks failures where the app should
// fall back to this browser's storage.
async function request(method, path, body) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw Object.assign(new Error('The server could not be reached.'), { offline: true })
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    throw Object.assign(new Error(data?.error ?? 'The server could not be reached.'), { offline: response.status >= 500 })
  }
  return data
}

const workload = ({ processes, options }) => ({
  processes: processes.map(({ pid, arrival, burst, priority }) => ({ pid, arrival, burst, priority })),
  options,
})

export const api = {
  list: () => request('GET', '/simulations'),
  get: (id) => request('GET', `/simulations/${id}`),
  create: (name, simulation) => request('POST', '/simulations', { name, ...workload(simulation) }),
  rename: (id, name) => request('PATCH', `/simulations/${id}`, { name }),
  remove: (id) => request('DELETE', `/simulations/${id}`),
  compare: (ids) => request('POST', '/simulations/compare', { ids }),
}
