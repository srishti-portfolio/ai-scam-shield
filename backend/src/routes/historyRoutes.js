import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../utils/httpError.js';
import { historyQuerySchema, idParamSchema } from '../validation/schemas.js';

/**
 * GET / (paged, optional kind filter), DELETE /:id, DELETE / (clear all).
 * The repository scopes every query to the signed-in user.
 *
 * @param {{ history: ReturnType<import('../repositories/historyRepository.js').createHistoryRepository>, authenticate: Function }} deps
 */
export function createHistoryRouter({ history, authenticate }) {
  const router = Router();
  router.use(authenticate);

  router.get('/', validate({ query: historyQuerySchema }), async (req, res) => {
    res.json(await history.list({ userId: req.user.id, ...req.valid.query }));
  });

  router.delete('/:id', validate({ params: idParamSchema }), async (req, res) => {
    const removed = await history.remove(req.user.id, req.valid.params.id);
    if (!removed) throw HttpError.notFound('History entry not found.');
    res.status(204).end();
  });

  router.delete('/', async (req, res) => {
    await history.clear(req.user.id);
    res.status(204).end();
  });

  return router;
}
