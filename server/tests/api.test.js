// Routes, validation and error handling, with an in-memory stand-in for MySQL.
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createApp } from '../src/app.js'

const ID = '11111111-1111-4111-8111-111111111111'
const workload = { name: 'Run', processes: [{ pid: 'P1', arrival: 0, burst: 3 }], options: { algorithm: 'fcfs', cores: 1 } }
let created
let failure = null
const fail = () => {
  if (failure) throw failure
}
const repository = {
  ping: async () => fail(),
  list: async () => (fail(), []),
  create: async (data) => ((created = data), ID),
  get: async () => null,
  getMany: async () => [],
  update: async () => true,
  remove: async () => false,
}

let server
let base
before(async () => {
  server = createApp(repository).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${server.address().port}/api`
})
after(() => server.close())

const send = (method, path, body) =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : body && JSON.stringify(body) })

describe('API', () => {
  it('computes results on the server and ignores client-sent ones', async () => {
    const response = await send('POST', '/simulations', { ...workload, result: { metrics: { makespan: 999 } } })
    assert.equal(response.status, 201)
    assert.equal(created.result.metrics.makespan, 3)
  })

  for (const [label, body] of [
    ['no name', { ...workload, name: ' ' }],
    ['long name', { ...workload, name: 'x'.repeat(81) }],
    ['bad burst', { ...workload, processes: [{ pid: 'P1', arrival: 0, burst: 0 }] }],
    ['numeric PID', { ...workload, processes: [{ pid: 7, arrival: 0, burst: 1 }] }],
    ['null process', { ...workload, processes: [null] }],
    ['text flag', { ...workload, options: { preemptive: 'no' } }],
    ['too many cores', { ...workload, options: { cores: 99 } }],
    ['broken JSON', '{oops'],
  ]) {
    it(`rejects ${label} with 400`, async () => {
      const response = await send('POST', '/simulations', body)
      assert.equal(response.status, 400)
      assert.ok((await response.json()).error)
    })
  }

  it('answers 404 for unknown or malformed ids', async () => {
    assert.equal((await send('GET', `/simulations/${ID}`)).status, 404)
    assert.equal((await send('GET', "/simulations/1' OR '1'='1")).status, 404)
    assert.equal((await send('DELETE', `/simulations/${ID}`)).status, 404)
  })

  it('validates updates and comparisons', async () => {
    assert.equal((await send('PATCH', `/simulations/${ID}`, {})).status, 400)
    assert.equal((await send('PATCH', `/simulations/${ID}`, { name: 'New' })).status, 204)
    assert.equal((await send('POST', '/simulations/compare', { ids: [ID] })).status, 400)
    assert.equal((await send('POST', '/simulations/compare', { ids: [ID, ID] })).status, 400)
  })

  it('reports an unreachable database as 503 and stays up', async () => {
    failure = Object.assign(new Error('refused'), { code: 'ECONNREFUSED' })
    assert.equal((await send('GET', '/simulations')).status, 503)
    assert.equal((await (await send('GET', '/health')).json()).database, 'offline')
    failure = null
    assert.equal((await (await send('GET', '/health')).json()).database, 'online')
  })
})
