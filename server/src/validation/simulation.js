// Checks request bodies and runs the engine, so stored results are never
// taken from the client.
import { simulate } from '../../../client/src/engine/index.js'

export class BadRequest extends Error {
  status = 400
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isId = (value) => typeof value === 'string' && UUID.test(value)

function readName(value) {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name || name.length > 80) throw new BadRequest('Name must be 1 to 80 characters.')
  return name
}

function readWorkload(body) {
  if (!isObject(body.options)) throw new BadRequest('options must be an object.')
  if (!Array.isArray(body.processes) || !body.processes.every(isObject)) throw new BadRequest('processes must be a list of objects.')
  for (const p of body.processes) {
    if (typeof p.pid !== 'string' || p.pid.trim().length > 40) throw new BadRequest('Each PID must be text of at most 40 characters.')
  }
  for (const key of ['preemptive', 'lowerIsHigher']) {
    if (body.options[key] !== undefined && typeof body.options[key] !== 'boolean') throw new BadRequest(`${key} must be true or false.`)
  }
  let result
  try {
    result = simulate(body.processes, body.options)
  } catch (error) {
    if (error.errors) throw new BadRequest(error.message)
    throw error
  }
  return { processes: result.processes, options: result.settings, result }
}

export function readNew(body) {
  if (!isObject(body)) throw new BadRequest('Send a JSON object.')
  return { name: readName(body.name), ...readWorkload(body) }
}

export function readChanges(body) {
  if (!isObject(body)) throw new BadRequest('Send a JSON object.')
  const changes = {}
  if (body.name !== undefined) changes.name = readName(body.name)
  if (body.processes !== undefined || body.options !== undefined) Object.assign(changes, readWorkload(body))
  if (!Object.keys(changes).length) throw new BadRequest('Nothing to update.')
  return changes
}

export function readIds(body) {
  const ids = body?.ids
  if (!Array.isArray(ids) || ids.length < 2 || ids.length > 6 || !ids.every(isId) || new Set(ids).size !== ids.length) {
    throw new BadRequest('Send 2 to 6 different simulation ids.')
  }
  return ids
}
