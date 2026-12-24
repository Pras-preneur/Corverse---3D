import express from 'express'
import { simulationRoutes } from './routes/simulations.js'

// Errors that mean the database is unreachable or not set up yet.
const OFFLINE = new Set([
  'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET', 'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR', 'ER_DBACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR', 'ER_NO_SUCH_TABLE',
])

export function createApp(repository) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', async (req, res) => {
    const database = await repository.ping().then(() => 'online', () => 'offline')
    res.json({ status: 'ok', database })
  })

  app.use('/api/simulations', simulationRoutes(repository))
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (OFFLINE.has(error.code)) return res.status(503).json({ error: 'The database is offline.' })
    const status = error.status ?? 500
    if (status === 500) console.error(error)
    // Internal details stay in the server log.
    res.status(status).json({ error: status === 500 ? 'Something went wrong on the server.' : error.message })
  })

  return app
}
