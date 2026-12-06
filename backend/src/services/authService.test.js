import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeUsers, STRONG_PASSWORD, testConfig } from '../../test/fakes.js';
import { createPasswordHasher } from '../utils/passwords.js';
import { createTokenService } from '../utils/tokens.js';
import { createAuthService } from './authService.js';

const credentials = { name: 'Asha', email: 'asha@example.com', password: STRONG_PASSWORD };

describe('createAuthService', () => {
  let users;
  let passwords;
  let tokens;
  let auth;

  beforeEach(() => {
    users = createFakeUsers();
    passwords = createPasswordHasher({ cost: 4 });
    tokens = createTokenService({ secret: testConfig.jwtSecret, expiresIn: '1h' });
    auth = createAuthService({ users, passwords, tokens });
  });

  it('signs a new user up with a hashed password and a session', async () => {
    const session = await auth.signup(credentials);

    expect(tokens.verify(session.token).userId).toBe(session.user.id);
    expect(session.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
    expect(session.user).not.toHaveProperty('passwordHash');
    expect(users.rows.get(session.user.id).passwordHash).not.toBe(STRONG_PASSWORD);
  });

  it('refuses a second account with the same email', async () => {
    await auth.signup(credentials);
    await expect(auth.signup(credentials)).rejects.toMatchObject({ status: 409 });
  });

  it('maps a database unique violation (race) to a 409', async () => {
    vi.spyOn(users, 'create').mockRejectedValue(Object.assign(new Error('dup'), { code: '23505' }));
    await expect(auth.signup(credentials)).rejects.toMatchObject({ status: 409 });
  });

  it('rethrows unexpected database errors', async () => {
    vi.spyOn(users, 'create').mockRejectedValue(new Error('connection lost'));
    await expect(auth.signup(credentials)).rejects.toThrow('connection lost');
  });

  it('logs in with the right password', async () => {
    await auth.signup(credentials);
    const session = await auth.login({ email: credentials.email, password: STRONG_PASSWORD });
    expect(session.user.email).toBe(credentials.email);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await auth.signup(credentials);
    const dummy = vi.spyOn(passwords, 'verifyAgainstDummy');

    const wrongPassword = await auth
      .login({ email: credentials.email, password: 'Wrong#123' })
      .catch((e) => e);
    const unknownEmail = await auth
      .login({ email: 'nobody@example.com', password: 'Wrong#123' })
      .catch((e) => e);

    expect(wrongPassword).toMatchObject({ status: 401, message: 'Invalid email or password.' });
    expect(unknownEmail).toMatchObject({ status: 401, message: 'Invalid email or password.' });
    expect(dummy).toHaveBeenCalledTimes(1);
  });
});
