import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, signUp } from '../../test/fakes.js';

describe('POST /api/analyze', () => {
  let context;
  let token;

  beforeEach(async () => {
    context = buildTestApp();
    ({ token } = await signUp(request(context.app)));
  });

  const analyze = (body) =>
    request(context.app).post('/api/analyze').set('Authorization', `Bearer ${token}`).send(body);

  it('returns a four-part report and saves it to history', async () => {
    const response = await analyze({
      kind: 'message',
      content: 'Share your OTP now: http://sbi-kyc.xyz',
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      kind: 'message',
      id: expect.any(String),
      createdAt: expect.any(String),
    });
    expect(Object.keys(response.body.result)).toEqual([
      'detect',
      'explain',
      'prevent',
      'empower',
      'sources',
    ]);
    expect(context.history.entries).toHaveLength(1);
  });

  it('checks a website address', async () => {
    const response = await analyze({ kind: 'website', content: 'paypal-login-verify.top' });
    expect(response.status).toBe(201);
    expect(response.body.result.explain.redFlags.map((flag) => flag.title)).toContain(
      'Domain pretends to be PayPal',
    );
  });

  it('shows a different empower tip on each check, even for the same content', async () => {
    const tips = [];
    for (let check = 0; check < 4; check += 1) {
      const response = await analyze({ kind: 'message', content: 'Share your OTP now.' });
      tips.push(response.body.result.empower.tip);
    }
    expect(new Set(tips).size).toBe(tips.length);
  });

  it('rejects an invalid URL for a link check', async () => {
    const response = await analyze({ kind: 'link', content: 'click here please' });
    expect(response.status).toBe(400);
    expect(context.gemini.generateJson).not.toHaveBeenCalled();
  });

  it('requires authentication', async () => {
    const response = await request(context.app)
      .post('/api/analyze')
      .send({ kind: 'message', content: 'hi' });
    expect(response.status).toBe(401);
  });
});
