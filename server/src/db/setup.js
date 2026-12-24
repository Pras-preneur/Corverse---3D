// Creates the database and tables. Safe to run again.
import { readFile } from 'node:fs/promises'
import mysql from 'mysql2/promise'
import { config } from '../config.js'

export async function setupDatabase(db = config.db) {
  const { database, ...server } = db
  if (!/^\w+$/.test(database)) throw new Error('DB_NAME may only contain letters, numbers and underscores.')
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
  let connection
  try {
    // An account limited to one database may not be allowed to create it.
    connection = await mysql.createConnection({ ...db, multipleStatements: true })
  } catch (error) {
    if (error.code !== 'ER_BAD_DB_ERROR') throw error
    connection = await mysql.createConnection({ ...server, multipleStatements: true })
    await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4`)
    await connection.query(`USE \`${database}\``)
  }
  try {
    await connection.query(schema)
  } finally {
    await connection.end()
  }
}

if (import.meta.filename === process.argv[1]) {
  try {
    await setupDatabase()
    console.log(`Database "${config.db.database}" is ready.`)
  } catch (error) {
    console.error(`Database setup failed: ${error.message || error.code}`)
    process.exitCode = 1
  }
}
