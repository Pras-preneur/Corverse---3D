// The scheduling engine must stay free of React and Three.js.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const engineDir = fileURLToPath(new URL('../src/engine', import.meta.url))
const forbidden = /from\s+['"](react|react-dom|three|@react-three|zustand|framer-motion)/

describe('engine purity', () => {
  it('imports no UI or 3D libraries', () => {
    const files = readdirSync(engineDir, { recursive: true }).filter((f) => /\.jsx?$/.test(f))
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      expect(readFileSync(join(engineDir, file), 'utf8'), file).not.toMatch(forbidden)
    }
  })
})
