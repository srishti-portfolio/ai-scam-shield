import { Router } from 'express';
import { createAuthLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import { toPublicUser } from '../repositories/userRepository.js';
import { loginSchema, signupSchema } from '../validation/schemas.js';

/**
 * POST /signup, POST /login, GET /me
 *
 * @param {{ authService: ReturnType<import('../services/authService.js').createAuthService>, authenticate: Function }} deps
 */
export function createAuthRouter({ authService, authenticate }) {
  const router = Router();
  const authLimiter = createAuthLimiter();

  router.post('/signup', authLimiter, validate({ body: signupSchema }), async (req, res) => {
    const { name, email, password } = req.valid.body;
    res.status(201).json(await authService.signup({ name, email, password }));
  });

  router.post('/login', authLimiter, validate({ body: loginSchema }), async (req, res) => {
    res.json(await authService.login(req.valid.body));
  });

  router.get('/me', authenticate, (req, res) => {
    res.json({ user: toPublicUser(req.user) });
  });

  return router;
}
