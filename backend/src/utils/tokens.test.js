import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { createTokenService } from './tokens.js';

const secret = 'a-very-long-test-secret-of-32-characters!';
const tokens = createTokenService({ secret, expiresIn: '1h' });
const user = { id: '3f1c2b6e-1111-4c3b-9c1a-000000000001', tokenVersion: 2 };

describe('createTokenService', () => {
  it('round-trips the user id and token version', () => {
    expect(tokens.verify(tokens.sign(user))).toEqual({ userId: user.id, tokenVersion: 2 });
  });

  it('rejects a token signed with another secret', () => {
    const forged = createTokenService({
      secret: 'another-secret-that-is-32-characters-long',
      expiresIn: '1h',
    });
    expect(tokens.verify(forged.sign(user))).toBeNull();
  });

  it('rejects an expired token', () => {
    const expired = jwt.sign({ tv: 0 }, secret, {
      subject: user.id,
      issuer: 'ai-scam-shield',
      expiresIn: -10,
    });
    expect(tokens.verify(expired)).toBeNull();
  });

  it('rejects a token with the wrong issuer', () => {
    const foreign = jwt.sign({ tv: 0 }, secret, { subject: user.id, issuer: 'someone-else' });
    expect(tokens.verify(foreign)).toBeNull();
  });

  it('rejects the "none" algorithm', () => {
    const unsigned = jwt.sign({ tv: 0 }, null, {
      subject: user.id,
      issuer: 'ai-scam-shield',
      algorithm: 'none',
    });
    expect(tokens.verify(unsigned)).toBeNull();
  });

  it('rejects garbage', () => {
    expect(tokens.verify('not-a-token')).toBeNull();
  });
});
