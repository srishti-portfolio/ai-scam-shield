import { Router } from 'express';
import { LIMITS } from '../constants.js';
import { createAiLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { analyzeSchema } from '../validation/schemas.js';

/**
 * POST / — checks an email, message, website or link and saves the report
 * to the user's history. The user's latest tips are passed in so the Empower
 * section never repeats one they just saw.
 *
 * @param {{
 *   analyzer: ReturnType<import('../services/scamAnalyzer.js').createScamAnalyzer>,
 *   history: ReturnType<import('../repositories/historyRepository.js').createHistoryRepository>,
 *   authenticate: Function
 * }} deps
 */
export function createAnalysisRouter({ analyzer, history, authenticate }) {
  const router = Router();

  router.post(
    '/',
    authenticate,
    createAiLimiter(),
    validate({ body: analyzeSchema }),
    async (req, res) => {
      const { kind, content } = req.valid.body;
      const recentTips = await history.recentTips(req.user.id, LIMITS.recentTipsToAvoid);
      const report = await analyzer.analyze({ kind, content, recentTips });
      const entry = await history.add({
        userId: req.user.id,
        kind,
        input: content,
        result: report,
      });
      res.status(201).json(entry);
    },
  );

  return router;
}
