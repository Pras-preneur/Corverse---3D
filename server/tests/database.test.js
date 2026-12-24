// Runs against a real server when TEST_DB_PORT is set. It creates and then
// drops its own database, coreverse_test.
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import mysql from 'mysql2/promise'
import { createRepository } from '../src/db/repository.js'
import { setupDatabase } from '../src/db/setup.js'
import { readNew } from '../src/validation/simulation.js'

const skip = !process.env.TEST_DB_PORT && 'set TEST_DB_PORT to run against MySQL'
const db = {
  host: process.env.TEST_DB_HOST || '127.0.0.1',
  port: Number(process.env.TEST_DB_PORT),
  user: process.env.TEST_DB_USER || 'root',
  password: process.env.TEST_DB_PASSWORD || '',
  database: 'coreverse_test',
}

const data = (name, algorithm) =>
  readNew({
    name,
    processes: [['P1', 0, 5], ['p1', 1, 3], ["x'); DROP TABLE simulations;--", 2, 8], ['P4', 3, 2]].map(([pid, arrival, burst]) => ({ pid, arrival, burst })),
    options: { algorithm, cores: 2, quantum: 2 },
  })

describe('MySQL repository', { skip }, () => {
  let repository
  before(async () => {
    await setupDatabase(db)
    await setupDatabase(db) // running twice must be harmless
    repository = createRepository(db)
  })
  after(async () => {
    await repository?.close()
    const connection = await mysql.createConnection({ ...db, database: undefined })
    await connection.query('DROP DATABASE coreverse_test')
    await connection.end()
  })

  it('saves and reopens a simulation exactly', async () => {
    const input = data('First', 'rr')
    const id = await repository.create(input)
    const saved = await repository.get(id)
    assert.equal(saved.name, 'First')
    assert.deepEqual(saved.processes, input.processes)
    assert.deepEqual(saved.options, input.options)
    assert.equal(saved.results.averageWaiting, input.result.metrics.averageWaiting)
    assert.equal(saved.events.length, input.result.events.length)
    assert.equal(saved.events.at(-1).message, input.result.events.at(-1).message)
  })

  it('renames, replaces, compares and deletes', async () => {
    const a = await repository.create(data('A', 'fcfs'))
    const b = await repository.create(data('B', 'sjf'))
    assert.equal(await repository.update(a, { name: 'Renamed' }), true)
    assert.equal(await repository.update(b, data('B2', 'rr')), true)
    const [first, second] = await repository.getMany([a, b])
    assert.equal(first.name, 'Renamed')
    assert.equal(first.options.algorithm, 'fcfs')
    assert.equal(second.options.algorithm, 'rr')
    assert.equal(await repository.remove(a), true)
    assert.equal(await repository.remove(a), false)
    assert.equal(await repository.get(a), null)
    assert.equal(await repository.update(a, { name: 'x' }), false)
  })

  it('stores a long timeline', async () => {
    const processes = Array.from({ length: 50 }, (_, i) => ({ pid: `P${i}`, arrival: 0, burst: 100 }))
    const input = readNew({ name: 'Big', processes, options: { algorithm: 'rr', quantum: 1, cores: 2, switchOverhead: 1 } })
    const saved = await repository.get(await repository.create(input))
    assert.equal(saved.events.length, input.result.events.length)
  })
})
