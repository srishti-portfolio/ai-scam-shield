import { describe, expect, it } from 'vitest';
import { createPasswordHasher } from './passwords.js';

const hasher = createPasswordHasher({ cost: 4 });

describe('createPasswordHasher', () => {
  it('never stores the plain password', async () => {
    const hash = await hasher.hash('Secret#123');
    expect(hash).not.toContain('Secret#123');
    expect(hash).toMatch(/^\$2[aby]\$04\$/);
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('Secret#123');
    await expect(hasher.verify('Secret#123', hash)).resolves.toBe(true);
    await expect(hasher.verify('secret#123', hash)).resolves.toBe(false);
  });

  it('always fails the dummy comparison', async () => {
    await expect(hasher.verifyAgainstDummy('anything')).resolves.toBe(false);
    await expect(hasher.verifyAgainstDummy('anything')).resolves.toBe(false);
  });

  it('uses a strong work factor by default', async () => {
    const hash = await createPasswordHasher().hash('Secret#123');
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
  });
});
