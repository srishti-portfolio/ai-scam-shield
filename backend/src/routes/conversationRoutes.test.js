import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, SAMPLE_TITLE, signUp } from '../../test/fakes.js';

const MISSING_ID = '8a6e0804-2bd0-4672-b79d-d97027f9071a';

describe('/api/conversations', () => {
  let context;
  let token;

  beforeEach(async () => {
    context = buildTestApp();
    ({ token } = await signUp(request(context.app)));
  });

  const api = (method, path, as = token) =>
    request(context.app)[method](`/api/conversations${path}`).set('Authorization', `Bearer ${as}`);

  const startChat = async (message) => {
    const response = await request(context.app)
      .post('/api/assistant/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ message });
    return response.body.conversation;
  };

  it('lists the user’s conversations, most recent first', async () => {
    const older = await startChat('First question');
    const newer = await startChat('Second question');

    const response = await api('get', '');
    expect(response.status).toBe(200);
    expect(response.body.items.map((item) => item.id)).toEqual([newer.id, older.id]);
    expect(response.body.items[0].title).toBe(SAMPLE_TITLE);
  });

  it('opens a conversation with its messages in order', async () => {
    const conversation = await startChat('Is this OTP message real?');

    const response = await api('get', `/${conversation.id}`);
    expect(response.status).toBe(200);
    expect(response.body.conversation.id).toBe(conversation.id);
    expect(response.body.messages.map((message) => message.role)).toEqual(['user', 'model']);
  });

  it('deletes a conversation', async () => {
    const conversation = await startChat('Delete me');

    expect((await api('delete', `/${conversation.id}`)).status).toBe(204);
    expect((await api('get', `/${conversation.id}`)).status).toBe(404);
    expect((await api('get', '')).body.items).toEqual([]);
  });

  it('hides other users’ conversations', async () => {
    const conversation = await startChat('Private');
    const { token: otherToken } = await signUp(request(context.app), {
      email: 'ravi@example.com',
    });

    expect((await api('get', '', otherToken)).body.items).toEqual([]);
    expect((await api('get', `/${conversation.id}`, otherToken)).status).toBe(404);
    expect((await api('delete', `/${conversation.id}`, otherToken)).status).toBe(404);
    expect(context.conversations.conversations).toHaveLength(1);
  });

  it('returns 404 for an unknown conversation and 400 for a malformed id', async () => {
    expect((await api('get', `/${MISSING_ID}`)).status).toBe(404);
    expect((await api('delete', '/not-an-id')).status).toBe(400);
  });

  it('requires authentication', async () => {
    expect((await request(context.app).get('/api/conversations')).status).toBe(401);
  });
});
