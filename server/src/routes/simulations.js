import { Router } from 'express'
import { isId, readChanges, readIds, readNew } from '../validation/simulation.js'

export function simulationRoutes(repository) {
  const router = Router()
  const missing = (res) => res.status(404).json({ error: 'Simulation not found.' })

  router.get('/', async (req, res) => res.json(await repository.list()))

  router.post('/', async (req, res) => {
    const id = await repository.create(readNew(req.body))
    res.status(201).json({ id })
  })

  router.post('/compare', async (req, res) => {
    const ids = readIds(req.body)
    const found = await repository.getMany(ids)
    if (found.length !== ids.length) return missing(res)
    res.json(found)
  })

  router.param('id', (req, res, next, id) => (isId(id) ? next() : missing(res)))

  router.get('/:id', async (req, res) => {
    const simulation = await repository.get(req.params.id)
    return simulation ? res.json(simulation) : missing(res)
  })

  router.patch('/:id', async (req, res) => {
    const updated = await repository.update(req.params.id, readChanges(req.body))
    return updated ? res.status(204).end() : missing(res)
  })

  router.delete('/:id', async (req, res) => {
    const removed = await repository.remove(req.params.id)
    return removed ? res.status(204).end() : missing(res)
  })

  return router
}
