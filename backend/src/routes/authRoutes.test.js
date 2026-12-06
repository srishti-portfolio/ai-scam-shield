import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, signUp, STRONG_PASSWORD } from '../../test/fakes.js';

describe('/api/auth', () => {
  let app;

  beforeEach(() => {
    ({ app } = buildTestApp());
  });

  describe('POST /signup', () => {
    it('creates an account and returns a session', async () => {
      const { response } = await signUp(request(app));
      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Asha Rao',
        email: 'asha@example.com',
        avatar: null,
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('refuses sign-up without accepting the privacy policy', async () => {
      const { response } = await signUp(request(app), { acceptPrivacy: false });
      expect(response.status).toBe(400);
      expect(response.body.error.message).toMatch(/privacy policy/);
    });

    it('refuses a weak password', async () => {
      const { response } = await signUp(request(app), { password: 'password' });
      expect(response.status).toBe(400);
      expect(response.body.error.details[0].field).toBe('password');
    });

    it('refuses a duplicate email regardless of case', async () => {
      await signUp(request(app));
      const { response } = await signUp(request(app), { email: 'ASHA@example.com' });
      expect(response.status).toBe(409);
    });
  });

  describe('POST /login', () => {
    it('signs in with the right credentials', async () => {
      await signUp(request(app));
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'asha@example.com', password: STRONG_PASSWORD });
      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe('asha@example.com');
    });

    it('rejects wrong credentials with a generic message', async () => {
      await signUp(request(app));
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'asha@example.com', password: 'Wrong#123' });
      expect(response.status).toBe(401);
      expect(response.body.error.message).toBe('Invalid email or password.');
    });
  });

  describe('GET /me', () => {
    it('returns the signed-in user', async () => {
      const { token } = await signUp(request(app));
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(200);
      expect(response.body.user.name).toBe('Asha Rao');
      expect(response.body.user).not.toHaveProperty('tokenVersion');
    });

    it('requires a token', async () => {
      expect((await request(app).get('/api/auth/me')).status).toBe(401);
    });
  });
});
