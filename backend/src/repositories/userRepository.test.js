import { describe, expect, it, vi } from 'vitest';
import { createUserRepository, isUniqueViolation, toPublicUser } from './userRepository.js';

const row = {
  id: 'u1',
  name: 'Asha',
  email: 'asha@example.com',
  password_hash: 'hash',
  avatar: null,
  token_version: 0,
  privacy_accepted_at: '2026-01-01',
  created_at: '2026-01-01',
};

function setup(rows = [row]) {
  const db = { query: vi.fn().mockResolvedValue(rows) };
  return { db, users: createUserRepository(db) };
}

describe('createUserRepository', () => {
  it('maps database rows to camelCase users', async () => {
    const { users } = setup();
    await expect(users.findById('u1')).resolves.toEqual({
      id: 'u1',
      name: 'Asha',
      email: 'asha@example.com',
      passwordHash: 'hash',
      avatar: null,
      tokenVersion: 0,
      privacyAcceptedAt: '2026-01-01',
      createdAt: '2026-01-01',
    });
  });

  it('returns null when no user matches', async () => {
    const { users } = setup([]);
    await expect(users.findByEmail('none@example.com')).resolves.toBeNull();
  });

  it('uses parameters, never string concatenation, for user input', async () => {
    const { db, users } = setup();
    await users.findByEmail("x' OR '1'='1");
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('WHERE email = $1');
    expect(params).toEqual(["x' OR '1'='1"]);
  });

  it('records privacy acceptance when creating a user', async () => {
    const { db, users } = setup();
    await users.create({ name: 'Asha', email: 'asha@example.com', passwordHash: 'hash' });
    expect(db.query.mock.calls[0][0]).toMatch(/privacy_accepted_at[\s\S]*now\(\)/);
  });

  it('updates only the provided fields', async () => {
    const { db, users } = setup();
    await users.updateProfile('u1', { name: 'New', avatar: null, email: undefined });
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('name = $2, avatar = $3');
    expect(sql).not.toContain('email =');
    expect(params).toEqual(['u1', 'New', null]);
  });

  it('just reads the user when there is nothing to update', async () => {
    const { db, users } = setup();
    await users.updateProfile('u1', {});
    expect(db.query.mock.calls[0][0]).toMatch(/^SELECT/);
  });

  it('bumps the token version when the password changes', async () => {
    const { db, users } = setup();
    await users.updatePassword('u1', 'new-hash');
    expect(db.query.mock.calls[0][0]).toContain('token_version = token_version + 1');
  });

  it('deletes a user by id', async () => {
    const { db, users } = setup();
    await users.remove('u1');
    expect(db.query).toHaveBeenCalledWith('DELETE FROM users WHERE id = $1', ['u1']);
  });
});

describe('toPublicUser', () => {
  it('removes the password hash and token version', () => {
    const user = { id: 'u1', name: 'A', passwordHash: 'h', tokenVersion: 1 };
    expect(toPublicUser(user)).toEqual({ id: 'u1', name: 'A' });
  });
});

describe('isUniqueViolation', () => {
  it('detects Postgres unique violations only', () => {
    expect(isUniqueViolation({ code: '23505' })).toBe(true);
    expect(isUniqueViolation(new Error('other'))).toBe(false);
    expect(isUniqueViolation(undefined)).toBe(false);
  });
});
