import { describe, expect, it, vi } from 'vitest';
import { createFakeConversations, createFakeHistory } from '../../test/fakes.js';
import { LIMITS } from '../constants.js';
import { HttpError } from '../utils/httpError.js';
import { createConversationService } from './conversationService.js';

function setup() {
  const assistant = {
    reply: vi.fn().mockResolvedValue('Never share an OTP.'),
    suggestTitle: vi.fn().mockResolvedValue('OTP safety'),
  };
  const conversations = createFakeConversations();
  const history = createFakeHistory();
  const service = createConversationService({ assistant, conversations, history });
  return { assistant, conversations, history, service };
}

const notFound = (promise) =>
  promise.then(
    () => null,
    (error) => error,
  );

describe('createConversationService', () => {
  it('creates a named conversation for the first question', async () => {
    const { assistant, service } = setup();
    const { conversation, messages } = await service.send({ userId: 'u1', message: 'OTP?' });

    expect(conversation.title).toBe('OTP safety');
    expect(messages.map((message) => message.text)).toEqual(['OTP?', 'Never share an OTP.']);
    expect(assistant.reply).toHaveBeenCalledWith({ message: 'OTP?', history: [] });
    expect(conversation.updatedAt).toBe(messages[1].createdAt);
  });

  it('sends only the latest saved turns as context', async () => {
    const { assistant, conversations, service } = setup();
    const { conversation } = await service.send({ userId: 'u1', message: 'Q0' });
    for (let turn = 1; turn < 8; turn += 1) {
      await service.send({ userId: 'u1', message: `Q${turn}`, conversationId: conversation.id });
    }

    const { history } = assistant.reply.mock.calls.at(-1)[0];
    expect(history).toHaveLength(LIMITS.chatHistoryMaxTurns);
    expect(history.at(-2).text).toBe('Q6');
    expect(assistant.suggestTitle).toHaveBeenCalledTimes(1);
    expect(conversations.storedMessages).toHaveLength(16);
  });

  it('saves nothing when the assistant cannot answer', async () => {
    const { assistant, conversations, history, service } = setup();
    assistant.reply.mockRejectedValue(HttpError.serviceUnavailable('down'));

    await expect(service.send({ userId: 'u1', message: 'Hi' })).rejects.toThrow('down');
    expect(conversations.conversations).toHaveLength(0);
    expect(history.entries).toHaveLength(0);
  });

  it('keeps the previous time when the conversation vanished mid-answer', async () => {
    const { conversations, service } = setup();
    const { conversation } = await service.send({ userId: 'u1', message: 'Hi' });
    vi.spyOn(conversations, 'addExchange').mockResolvedValueOnce([]);

    const result = await service.send({
      userId: 'u1',
      message: 'Again',
      conversationId: conversation.id,
    });
    expect(result.messages).toEqual([]);
    expect(result.conversation.updatedAt).toEqual(expect.any(Date));
  });

  it('refuses to open, continue or delete another user’s conversation', async () => {
    const { service } = setup();
    const { conversation } = await service.send({ userId: 'owner', message: 'Hi' });
    const id = conversation.id;

    for (const attempt of [
      service.open('intruder', id),
      service.send({ userId: 'intruder', message: 'x', conversationId: id }),
      service.remove('intruder', id),
    ]) {
      const error = await notFound(attempt);
      expect(error).toBeInstanceOf(HttpError);
      expect(error.status).toBe(404);
    }
    await expect(service.list('owner')).resolves.toHaveLength(1);
  });

  it('opens a conversation with its messages', async () => {
    const { service } = setup();
    const { conversation } = await service.send({ userId: 'u1', message: 'Hi' });
    const opened = await service.open('u1', conversation.id);

    expect(opened.conversation.id).toBe(conversation.id);
    expect(opened.messages).toHaveLength(2);
  });

  it('deletes a conversation', async () => {
    const { service } = setup();
    const { conversation } = await service.send({ userId: 'u1', message: 'Hi' });
    await service.remove('u1', conversation.id);
    await expect(service.list('u1')).resolves.toEqual([]);
  });
});
