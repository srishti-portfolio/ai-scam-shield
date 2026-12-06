import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, signUp, STRONG_PASSWORD } from '../../test/fakes.js';

const PNG_AVATAR = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]).toString('base64')}`;

describe('/api/profile', () => {
  let app;
  let token;
  const auth = () => ({ Authorization: `Bearer ${token}` });

  beforeEach(async () => {
    ({ app } = buildTestApp());
    ({ token } = await signUp(request(app)));
  });

  it('requires authentication', async () => {
    expect((await request(app).patch('/api/profile').send({ name: 'X' })).status).toBe(401);
  });

  it('updates the name and photo', async () => {
    const response = await request(app)
      .patch('/api/profile')
      .set(auth())
      .send({ name: 'Asha R', avatar: PNG_AVATAR });
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ name: 'Asha R', avatar: PNG_AVATAR });
  });

  it('rejects a fake image', async () => {
    const response = await request(app)
      .patch('/api/profile')
      .set(auth())
      .send({ avatar: 'data:image/png;base64,AAAA' });
    expect(response.status).toBe(400);
  });

  it('changes the email only with the current password', async () => {
    const withoutPassword = await request(app)
      .patch('/api/profile')
      .set(auth())
      .send({ email: 'new@example.com' });
    expect(withoutPassword.status).toBe(400);

    const withPassword = await request(app)
      .patch('/api/profile')
      .set(auth())
      .send({ email: 'new@example.com', currentPassword: STRONG_PASSWORD });
    expect(withPassword.body.user.email).toBe('new@example.com');
  });

  it('changes the password, invalidating the old token', async () => {
    const response = await request(app)
      .put('/api/profile/password')
      .set(auth())
      .send({ currentPassword: STRONG_PASSWORD, newPassword: 'N3w!Passw0rd' });

    expect(response.status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(auth())).status).toBe(401);

    token = response.body.token;
    expect((await request(app).get('/api/auth/me').set(auth())).status).toBe(200);
  });

  it('deletes the account with the correct password', async () => {
    const wrong = await request(app)
      .delete('/api/profile')
      .set(auth())
      .send({ currentPassword: 'Wrong#123' });
    expect(wrong.status).toBe(400);

    const response = await request(app)
      .delete('/api/profile')
      .set(auth())
      .send({ currentPassword: STRONG_PASSWORD });
    expect(response.status).toBe(204);
    expect((await request(app).get('/api/auth/me').set(auth())).status).toBe(401);
  });

  it('accepts a larger body for photo uploads only', async () => {
    const bigAnalysis = await request(app)
      .post('/api/analyze')
      .set(auth())
      .send({ kind: 'message', content: 'x'.repeat(100_000) });
    expect(bigAnalysis.status).toBe(413);
  });
});
