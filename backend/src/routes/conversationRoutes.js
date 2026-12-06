import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validation/schemas.js';

/**
 * GET / (the user's chats, newest first), GET /:id (one chat with its
 * messages) and DELETE /:id. Every call is limited to the signed-in user.
 *
 * @param {{
 *   conversationService: ReturnType<import('../services/conversationService.js').createConversationService>,
 *   authenticate: Function
 * }} deps
 */
export function createConversationRouter({ conversationService, authenticate }) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res) => {
    res.json({ items: await conversationService.list(req.user.id) });
  });

  router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
    res.json(await conversationService.open(req.user.id, req.valid.params.id));
  });

  router.delete('/:id', validate({ params: idParamSchema }), async (req, res) => {
    await conversationService.remove(req.user.id, req.valid.params.id);
    res.status(204).end();
  });

  return router;
}
