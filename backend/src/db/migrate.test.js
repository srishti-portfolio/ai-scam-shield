import { describe, expect, it, vi } from 'vitest';
import { HISTORY_KINDS } from '../constants.js';
import { migrate, MIGRATIONS } from './migrate.js';

describe('migrate', () => {
  it('runs every statement in order', async () => {
    const db = { query: vi.fn().mockResolvedValue([]) };
    await migrate(db);
    expect(db.query.mock.calls.map(([sql]) => sql)).toEqual([...MIGRATIONS]);
  });

  it('stops at the first failure', async () => {
    const db = { query: vi.fn().mockRejectedValueOnce(new Error('denied')) };
    await expect(migrate(db)).rejects.toThrow('denied');
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  it('is safe to run repeatedly', () => {
    expect(MIGRATIONS.every((sql) => /IF NOT EXISTS/.test(sql))).toBe(true);
  });

  it('creates users before history (foreign key order)', () => {
    expect(MIGRATIONS[0]).toMatch(/CREATE TABLE IF NOT EXISTS users/);
    expect(MIGRATIONS[1]).toMatch(/REFERENCES users\(id\) ON DELETE CASCADE/);
  });

  it('restricts history kinds at the database level', () => {
    for (const kind of HISTORY_KINDS) expect(MIGRATIONS[1]).toContain(`'${kind}'`);
  });

  it('deletes a user’s conversations and their messages with the account', () => {
    const conversations = MIGRATIONS.find((sql) =>
      sql.includes('TABLE IF NOT EXISTS conversations'),
    );
    const messages = MIGRATIONS.find((sql) =>
      sql.includes('TABLE IF NOT EXISTS conversation_messages'),
    );
    expect(conversations).toMatch(/REFERENCES users\(id\) ON DELETE CASCADE/);
    expect(messages).toMatch(/REFERENCES conversations\(id\) ON DELETE CASCADE/);
    expect(MIGRATIONS.indexOf(conversations)).toBeLessThan(MIGRATIONS.indexOf(messages));
  });
});
