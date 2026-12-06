import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createAiLimiter, createApiLimiter, createAuthLimiter } from './rateLimiters.js';

function appWith(limiter, user) {
  const app = express();
  app.use((req, _res, next) => {
    req.user = user;
    next();
  });
  app.get('/', limiter, (_req, res) => res.send('ok'));
  return app;
}

async function hit(app, times) {
  let response;
  for (let count = 0; count < times; count += 1) response = await request(app).get('/');
  return response;
}

describe('rate limiters', () => {
  it('blocks the 21st auth attempt from the same IP within 15 minutes', async () => {
    const app = appWith(createAuthLimiter());
    expect((await hit(app, 20)).status).toBe(200);

    const blocked = await hit(app, 1);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.message).toMatch(/Too many requests/);
  });

  it('limits AI requests per signed-in user', async () => {
    const limiter = createAiLimiter();
    const alice = appWith(limiter, { id: 'alice' });
    const bob = appWith(limiter, { id: 'bob' });

    expect((await hit(alice, 13)).status).toBe(429);
    expect((await hit(bob, 1)).status).toBe(200);
  });

  it('falls back to the IP address when there is no user', async () => {
    const app = appWith(createAiLimiter());
    expect((await hit(app, 1)).status).toBe(200);
  });

  it('sends standard rate-limit headers', async () => {
    const response = await hit(appWith(createApiLimiter()), 1);
    expect(response.headers).toHaveProperty('ratelimit-policy');
    expect(response.headers).not.toHaveProperty('x-ratelimit-limit');
  });
});
