import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const MINUTE = 60_000;

const shared = {
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: { message: 'Too many requests. Please wait a moment and try again.' } },
};

/** Broad limit for every API route, per IP address. */
export const createApiLimiter = () => rateLimit({ ...shared, windowMs: MINUTE, limit: 120 });

/** Slows down password guessing on sign-in and sign-up, per IP address. */
export const createAuthLimiter = () => rateLimit({ ...shared, windowMs: 15 * MINUTE, limit: 20 });

/**
 * Protects the Gemini quota. Runs after authentication, so it limits each
 * signed-in user rather than a shared IP address.
 */
export const createAiLimiter = () =>
  rateLimit({
    ...shared,
    windowMs: MINUTE,
    limit: 12,
    keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip),
  });
