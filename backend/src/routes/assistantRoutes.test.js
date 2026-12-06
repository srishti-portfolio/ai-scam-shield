import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, SAMPLE_ANSWER, SAMPLE_TITLE, signUp } from '../../test/fakes.js';

describe('POST /api/assistant/chat', () => {
  let context;
  let token;

  beforeEach(async () => {
    context = buildTestApp();
    ({ token } = await signUp(request(context.app)));
  });

  const chat = (body, as = token) =>
    request(context.app)
      .post('/api/assistant/chat')
      .set('Authorization', `Bearer ${as}`)
      .send(body);

  it('starts a new conversation with an AI-generated name', async () => {
    const response = await chat({ message: 'How do I spot phishing?' });

    expect(response.status).toBe(201);
    expect(response.body.conversation).toMatchObject({
      id: expect.any(String),
      title: SAMPLE_TITLE,
    });
    expect(response.body.messages).toEqual([
      expect.objectContaining({ role: 'user', text: 'How do I spot phishing?' }),
      expect.objectContaining({ role: 'model', text: SAMPLE_ANSWER }),
    ]);
  });

  it('also records the question in history', async () => {
    const response = await chat({ message: 'How do I spot phishing?' });
    expect(context.history.entries[0]).toMatchObject({
      kind: 'assistant',
      input: 'How do I spot phishing?',
      result: { answer: SAMPLE_ANSWER, conversationId: response.body.conversation.id },
    });
  });

  it('continues a conversation using the saved turns as context', async () => {
    const first = await chat({ message: 'Spot scams?' });
    const conversationId = first.body.conversation.id;
    context.gemini.generateText.mockClear();

    const second = await chat({ message: 'And on WhatsApp?', conversationId });

    expect(second.status).toBe(201);
    expect(second.body.conversation.title).toBe(SAMPLE_TITLE);
    expect(context.gemini.generateText).toHaveBeenCalledTimes(1);
    expect(context.gemini.generateText.mock.calls[0][0].contents).toEqual([
      { role: 'user', parts: [{ text: 'Spot scams?' }] },
      { role: 'model', parts: [{ text: SAMPLE_ANSWER }] },
      { role: 'user', parts: [{ text: 'And on WhatsApp?' }] },
    ]);
    expect(context.conversations.storedMessages).toHaveLength(4);
  });

  it('will not continue another user’s conversation', async () => {
    const first = await chat({ message: 'My chat' });
    const { token: otherToken } = await signUp(request(context.app), {
      email: 'ravi@example.com',
    });

    const response = await chat(
      { message: 'Let me in', conversationId: first.body.conversation.id },
      otherToken,
    );
    expect(response.status).toBe(404);
  });

  it('returns 503 when the AI is down, without saving anything', async () => {
    context.gemini.generateText.mockRejectedValue(new Error('down'));
    const response = await chat({ message: 'Hello?' });

    expect(response.status).toBe(503);
    expect(context.history.entries).toHaveLength(0);
    expect(context.conversations.conversations).toHaveLength(0);
  });

  it('rejects an empty question and client-supplied history', async () => {
    expect((await chat({ message: '   ' })).status).toBe(400);
    expect((await chat({ message: 'hi', history: [] })).status).toBe(400);
  });

  it('requires authentication', async () => {
    const response = await request(context.app).post('/api/assistant/chat').send({ message: 'hi' });
    expect(response.status).toBe(401);
  });
});
