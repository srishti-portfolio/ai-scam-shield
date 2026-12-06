import { Router } from 'express';
import { createAiLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { chatSchema } from '../validation/schemas.js';

/**
 * POST /chat — answers a cyber-safety question inside a saved conversation
 * (a new one when no conversationId is sent) and records it in history.
 *
 * @param {{
 *   conversationService: ReturnType<import('../services/conversationService.js').createConversationService>,
 *   authenticate: Function
 * }} deps
 */
export function createAssistantRouter({ conversationService, authenticate }) {
  const router = Router();

  router.post(
    '/chat',
    authenticate,
    createAiLimiter(),
    validate({ body: chatSchema }),
    async (req, res) => {
      const exchange = await conversationService.send({ userId: req.user.id, ...req.valid.body });
      res.status(201).json(exchange);
    },
  );

  return router;
}
