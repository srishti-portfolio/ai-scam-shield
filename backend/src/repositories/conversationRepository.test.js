import { describe, expect, it, vi } from 'vitest';
import { LIMITS } from '../constants.js';
import { createConversationRepository } from './conversationRepository.js';

const conversationRow = (id) => ({
  id,
  title: 'OTP scam question',
  created_at: '2026-01-01',
  updated_at: '2026-01-02',
});

const messageRow = (id, role) => ({ id, role, text: `${role} text`, created_at: '2026-01-02' });

function setup(rows = []) {
  const db = { query: vi.fn().mockResolvedValue(rows) };
  return { db, conversations: createConversationRepository(db) };
}

describe('createConversationRepository', () => {
  it('creates a conversation for the user', async () => {
    const { db, conversations } = setup([conversationRow('c1')]);
    const conversation = await conversations.create({ userId: 'u1', title: 'OTP scam question' });

    expect(conversation).toEqual({
      id: 'c1',
      title: 'OTP scam question',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-02',
    });
    expect(db.query.mock.calls[0][1]).toEqual(['u1', 'OTP scam question']);
  });

  it('shortens a title that is too long for the column', async () => {
    const { db, conversations } = setup([conversationRow('c1')]);
    await conversations.create({ userId: 'u1', title: 'x'.repeat(200) });
    expect(db.query.mock.calls[0][1][1]).toHaveLength(LIMITS.conversationTitleMaxLength);
  });

  it('lists only the user’s conversations, most recent first', async () => {
    const { db, conversations } = setup([conversationRow('c2'), conversationRow('c1')]);
    const list = await conversations.list('u1');

    expect(list.map((item) => item.id)).toEqual(['c2', 'c1']);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('WHERE user_id = $1');
    expect(sql).toContain('ORDER BY updated_at DESC');
    expect(params).toEqual(['u1', LIMITS.conversationListMaxSize]);
  });

  it('finds a conversation only for its owner', async () => {
    const { db, conversations } = setup([conversationRow('c1')]);
    await expect(conversations.find('u1', 'c1')).resolves.toMatchObject({ id: 'c1' });
    expect(db.query.mock.calls[0][0]).toContain('user_id = $2');
    expect(db.query.mock.calls[0][1]).toEqual(['c1', 'u1']);
  });

  it('returns null when the conversation is missing or someone else’s', async () => {
    const { conversations } = setup([]);
    await expect(conversations.find('u1', 'c9')).resolves.toBeNull();
  });

  it('returns the latest messages oldest first, checking the owner', async () => {
    const { db, conversations } = setup([messageRow(7, 'user'), messageRow(8, 'model')]);
    const messages = await conversations.messages({
      userId: 'u1',
      conversationId: 'c1',
      limit: 10,
    });

    expect(messages).toEqual([
      { id: '7', role: 'user', text: 'user text', createdAt: '2026-01-02' },
      { id: '8', role: 'model', text: 'model text', createdAt: '2026-01-02' },
    ]);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('c.user_id = $2');
    expect(params).toEqual(['c1', 'u1', 10]);
  });

  it('saves a question and answer in one statement scoped to the owner', async () => {
    const { db, conversations } = setup([messageRow(1, 'user'), messageRow(2, 'model')]);
    const saved = await conversations.addExchange({
      userId: 'u1',
      conversationId: 'c1',
      question: 'Is this safe?',
      answer: 'No.',
    });

    expect(saved.map((message) => message.role)).toEqual(['user', 'model']);
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain('UPDATE conversations SET updated_at = now()');
    expect(sql).toContain('WHERE id = $1 AND user_id = $2');
    expect(params).toEqual(['c1', 'u1', 'Is this safe?', 'No.']);
  });

  it('reports whether a conversation was deleted', async () => {
    const { db, conversations } = setup([{ id: 'c1' }]);
    await expect(conversations.remove('u1', 'c1')).resolves.toBe(true);
    expect(db.query.mock.calls[0][1]).toEqual(['c1', 'u1']);

    db.query.mockResolvedValueOnce([]);
    await expect(conversations.remove('u1', 'c1')).resolves.toBe(false);
  });
});
