import { createApp } from './app.js'
import { config } from './config.js'
import { createRepository } from './db/repository.js'

const app = createApp(createRepository(config.db))

app.listen(config.port, config.host, (error) => {
  if (error) throw error
  console.log(`API listening on http://${config.host}:${config.port}`)
})
