// All settings come from environment variables (server/.env in development).
export const config = {
  host: process.env.API_HOST || '127.0.0.1',
  port: Number(process.env.API_PORT) || 4000,
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'coreverse',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'coreverse',
  },
}
