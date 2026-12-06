import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeUsers, testConfig } from '../../test/fakes.js';
import { createTokenService } from '../utils/tokens.js';
import { createAuthenticate } from './authenticate.js';

const requestWith = (authorization) => ({
  get: (name) => (name === 'authorization' ? authorization : undefined),
});

describe('createAuthenticate', () => {
  let users;
  let tokens;
  let authenticate;
  let user;

  beforeEach(async () => {
    users = createFakeUsers();
    tokens = createTokenService({ secret: testConfig.jwtSecret, expiresIn: '1h' });
    authenticate = createAuthenticate({ tokens, users });
    user = await users.create({ name: 'Asha', email: 'a@example.com', passwordHash: 'h' });
  });

  it('loads the user for a valid token', async () => {
    const req = requestWith(`Bearer ${tokens.sign(user)}`);
    const next = vi.fn();
    await authenticate(req, {}, next);
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledOnce();
  });

  it.each([undefined, '', 'Basic abc', 'Bearer'])(
    'rejects a missing or malformed header (%s)',
    async (header) => {
      await expect(authenticate(requestWith(header), {}, vi.fn())).rejects.toMatchObject({
        status: 401,
        message: 'Please sign in to continue.',
      });
    },
  );

  it('rejects an invalid token', async () => {
    await expect(authenticate(requestWith('Bearer nope'), {}, vi.fn())).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rejects a token for a deleted user', async () => {
    const token = tokens.sign(user);
    await users.remove(user.id);
    await expect(authenticate(requestWith(`Bearer ${token}`), {}, vi.fn())).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rejects a token issued before a password change', async () => {
    const token = tokens.sign(user);
    await users.updatePassword(user.id, 'new-hash');
    await expect(authenticate(requestWith(`Bearer ${token}`), {}, vi.fn())).rejects.toMatchObject({
      status: 401,
      message: 'Your session has expired. Please sign in again.',
    });
  });
});
