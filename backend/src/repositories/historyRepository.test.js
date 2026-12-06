import { describe, expect, it, vi } from 'vitest';
import { LIMITS } from '../constants.js';
import { createHistoryRepository } from './historyRepository.js';

const row = (id) => ({
  id,
  kind: 'email',
  input: 'text',
  result: { a: 1 },
  created_at: '2026-01-01',
});

function setup(rows = []) {
  const db = { query: vi.fn().mockResolvedValue(rows) };
  return { db, history: createHistoryRepository(db) };
}

describe('createHistoryRepository', () => {
  it('stores an entry with the result as JSON and returns it', async () => {
    const { db, history } = setup([row('h1')]);
    const entry = await history.add({
      userId: 'u1',
      kind: 'email',
      input: 'text',
      result: { a: 1 },
    });

    expect(entry).toEqual({
      id: 'h1',
      kind: 'email',
      input: 'text',
      result: { a: 1 },
      createdAt: '2026-01-01',
    });
    expect(db.query.mock.calls[0][1]).toEqual(['u1', 'email', 'text', '{"a":1}']);
  });

  it('truncates very long input before storing it', async () => {
    const { db, history } = setup([row('h1')]);
    await history.add({ userId: 'u1', kind: 'email', input: 'x'.repeat(9000), result: {} });
    expect(db.query.mock.calls[0][1][2]).toHaveLength(LIMITS.storedInputMaxLength);
  });

  it('lists the user’s entries and reports whether more exist', async () => {
    const { db, history } = setup([row('h1'), row('h2'), row('h3')]);
    const page = await history.list({ userId: 'u1', limit: 2, offset: 0 });

    expect(page.items.map((entry) => entry.id)).toEqual(['h1', 'h2']);
    expect(page.hasMore).toBe(true);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('WHERE user_id = $1');
    expect(params).toEqual(['u1', null, 3, 0]);
  });

  it('passes the kind filter', async () => {
    const { db, history } = setup([row('h1')]);
    const page = await history.list({ userId: 'u1', kind: 'link', limit: 5, offset: 10 });
    expect(page.hasMore).toBe(false);
    expect(db.query.mock.calls[0][1]).toEqual(['u1', 'link', 6, 10]);
  });

  it('deletes only the user’s own entry', async () => {
    const { db, history } = setup([{ id: 'h1' }]);
    await expect(history.remove('u1', 'h1')).resolves.toBe(true);
    expect(db.query.mock.calls[0][0]).toContain('WHERE id = $1 AND user_id = $2');
  });

  it('reports false when the entry is missing or belongs to someone else', async () => {
    const { history } = setup([]);
    await expect(history.remove('u1', 'h9')).resolves.toBe(false);
  });

  it('clears all of a user’s history', async () => {
    const { db, history } = setup();
    await history.clear('u1');
    expect(db.query).toHaveBeenCalledWith('DELETE FROM history WHERE user_id = $1', ['u1']);
  });
  it('returns the user’s latest empower tips, newest first', async () => {
    const { db, history } = setup([{ tip: 'Newest' }, { tip: 'Older' }]);
    await expect(history.recentTips('u1', 5)).resolves.toEqual(['Newest', 'Older']);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('WHERE user_id = $1');
    expect(sql).toContain('ORDER BY created_at DESC');
    expect(params).toEqual(['u1', 5]);
  });
});
