// All SQL lives here. Every value is passed as a parameter.
import { randomUUID } from 'node:crypto'
import mysql from 'mysql2/promise'

const CHUNK = 1000

export function createRepository(db) {
  const pool = mysql.createPool({ ...db, timezone: 'Z', connectTimeout: 3000, connectionLimit: 5 })

  async function transaction(work) {
    const connection = await pool.getConnection()
    try {
      await connection.beginTransaction()
      const value = await work(connection)
      await connection.commit()
      return value
    } catch (error) {
      await connection.rollback().catch(() => {})
      throw error
    } finally {
      connection.release()
    }
  }

  const settingValues = (s) => [s.algorithm, s.cores, s.quantum, s.preemptive, s.lowerIsHigher, s.agingInterval, s.switchOverhead]

  async function writeDetails(connection, id, { processes, result }) {
    for (const table of ['processes', 'results', 'timeline_events']) {
      await connection.execute(`DELETE FROM ${table} WHERE simulation_id = ?`, [id])
    }
    await connection.query('INSERT INTO processes (simulation_id, position, pid, arrival, burst, priority) VALUES ?', [
      processes.map((p, i) => [id, i, p.pid, p.arrival, p.burst, p.priority]),
    ])
    const m = result.metrics
    await connection.execute(
      `INSERT INTO results (simulation_id, average_waiting, average_turnaround, average_response, makespan, utilization, context_switches, load_imbalance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, m.averageWaiting, m.averageTurnaround, m.averageResponse, m.makespan, m.utilization, m.contextSwitches, m.loadImbalance],
    )
    for (let start = 0; start < result.events.length; start += CHUNK) {
      await connection.query('INSERT INTO timeline_events (simulation_id, seq, time, type, pid, core, message) VALUES ?', [
        result.events.slice(start, start + CHUNK).map((e, i) => [id, start + i, e.time, e.type, e.pid ?? null, e.core ?? null, e.message]),
      ])
    }
  }

  const SUMMARY = `SELECT s.*, r.average_waiting, r.average_turnaround, r.average_response, r.makespan, r.utilization,
      r.context_switches, r.load_imbalance,
      (SELECT COUNT(*) FROM processes p WHERE p.simulation_id = s.id) AS process_count
    FROM simulations s JOIN results r ON r.simulation_id = s.id`

  const toSummary = (row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    processCount: Number(row.process_count),
    options: {
      algorithm: row.algorithm,
      cores: row.cores,
      quantum: row.quantum,
      preemptive: Boolean(row.preemptive),
      lowerIsHigher: Boolean(row.lower_is_higher),
      agingInterval: row.aging_interval,
      switchOverhead: row.switch_overhead,
    },
    results: {
      averageWaiting: row.average_waiting,
      averageTurnaround: row.average_turnaround,
      averageResponse: row.average_response,
      makespan: row.makespan,
      utilization: row.utilization,
      contextSwitches: row.context_switches,
      loadImbalance: row.load_imbalance,
    },
  })

  return {
    ping: () => pool.query('SELECT 1 FROM simulations LIMIT 1'),
    close: () => pool.end(),

    async list() {
      const [rows] = await pool.query(`${SUMMARY} ORDER BY s.created_at DESC, s.id LIMIT 200`)
      return rows.map(toSummary)
    },

    async get(id) {
      const [rows] = await pool.execute(`${SUMMARY} WHERE s.id = ?`, [id])
      if (!rows.length) return null
      const [processes] = await pool.execute('SELECT pid, arrival, burst, priority FROM processes WHERE simulation_id = ? ORDER BY position', [id])
      const [events] = await pool.execute('SELECT time, type, pid, core, message FROM timeline_events WHERE simulation_id = ? ORDER BY seq', [id])
      return { ...toSummary(rows[0]), processes, events }
    },

    async getMany(ids) {
      const [rows] = await pool.query(`${SUMMARY} WHERE s.id IN (?)`, [ids])
      const found = new Map(rows.map((row) => [row.id, toSummary(row)]))
      return ids.map((id) => found.get(id)).filter(Boolean)
    },

    async create(data) {
      const id = randomUUID()
      const now = new Date()
      await transaction(async (connection) => {
        await connection.execute(
          `INSERT INTO simulations (id, name, algorithm, cores, quantum, preemptive, lower_is_higher, aging_interval, switch_overhead, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, data.name, ...settingValues(data.options), now, now],
        )
        await writeDetails(connection, id, data)
      })
      return id
    },

    // `name` alone renames; with `result` the workload and its outputs are replaced too.
    update(id, data) {
      return transaction(async (connection) => {
        const [rows] = await connection.execute('SELECT id FROM simulations WHERE id = ? FOR UPDATE', [id])
        if (!rows.length) return false
        await connection.execute('UPDATE simulations SET name = COALESCE(?, name), updated_at = ? WHERE id = ?', [data.name ?? null, new Date(), id])
        if (data.result) {
          await connection.execute(
            `UPDATE simulations SET algorithm = ?, cores = ?, quantum = ?, preemptive = ?, lower_is_higher = ?, aging_interval = ?, switch_overhead = ?
             WHERE id = ?`,
            [...settingValues(data.options), id],
          )
          await writeDetails(connection, id, data)
        }
        return true
      })
    },

    async remove(id) {
      const [outcome] = await pool.execute('DELETE FROM simulations WHERE id = ?', [id])
      return outcome.affectedRows > 0
    },
  }
}
