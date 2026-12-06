import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { assistantApi, conversationsApi } from '../api/services.js';
import { rejectWith } from '../test/helpers.jsx';
import { useChat } from './useChat.js';

vi.mock('../api/services.js', () => ({
  assistantApi: { chat: vi.fn() },
  conversationsApi: { get: vi.fn() },
}));

const message = (id, role, text) => ({ id, role, text, createdAt: '' });
const conversation = (id) => ({ id, title: `Chat ${id}`, updatedAt: '' });

function deferred() {
  let resolve;
  const promise = new Promise((done) => (resolve = done));
  return { promise, resolve };
}

function renderChat(initialId) {
  const callbacks = { onSaved: vi.fn(), onCreated: vi.fn() };
  const hook = renderHook(({ id }) => useChat(id, callbacks), {
    initialProps: { id: initialId },
  });
  return { ...hook, callbacks };
}

beforeEach(() => {
  vi.mocked(assistantApi.chat).mockReset();
  vi.mocked(conversationsApi.get).mockReset();
});

describe('useChat', () => {
  it('starts as an empty new chat without loading anything', () => {
    const { result } = renderChat(undefined);
    expect(result.current).toMatchObject({ messages: [], status: 'ready', isSending: false });
    expect(conversationsApi.get).not.toHaveBeenCalled();
  });

  it('loads a saved conversation', async () => {
    conversationsApi.get.mockResolvedValue({ messages: [message('1', 'user', 'Hi')] });
    const { result } = renderChat('c1');

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.messages).toEqual([message('1', 'user', 'Hi')]);
  });

  it('reports a conversation that cannot be loaded', async () => {
    conversationsApi.get.mockImplementation(
      rejectWith(new ApiError(404, 'Conversation not found.')),
    );
    const { result } = renderChat('c1');
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.loadError).toBe('Conversation not found.');
  });

  it('stops loading a conversation the user has left', async () => {
    conversationsApi.get.mockImplementation(
      (_id, { signal }) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () => reject(new Error('aborted'))),
        ),
    );
    const { result, rerender } = renderChat('c1');
    rerender({ id: undefined });

    await waitFor(() => expect(conversationsApi.get.mock.calls[0][1].signal.aborted).toBe(true));
    expect(result.current).toMatchObject({ status: 'ready', loadError: null });
  });

  it('creates a conversation from the first question, without reloading it', async () => {
    const answer = deferred();
    assistantApi.chat.mockReturnValue(answer.promise);
    const { result, rerender, callbacks } = renderChat(undefined);

    let sent;
    act(() => {
      sent = result.current.send('Is this a scam?');
    });
    expect(result.current).toMatchObject({ pendingQuestion: 'Is this a scam?', isSending: true });

    const created = conversation('c-new');
    await act(async () => {
      answer.resolve({
        conversation: created,
        messages: [message('1', 'user', 'Is this a scam?'), message('2', 'model', 'Yes.')],
      });
      await sent;
    });

    expect(await sent).toBe(true);
    expect(callbacks.onSaved).toHaveBeenCalledWith(created);
    expect(callbacks.onCreated).toHaveBeenCalledWith(created);
    rerender({ id: 'c-new' });
    expect(result.current.messages.map((item) => item.text)).toEqual(['Is this a scam?', 'Yes.']);
    expect(result.current.pendingQuestion).toBeNull();
    expect(conversationsApi.get).not.toHaveBeenCalled();
  });

  it('adds answers to an open conversation', async () => {
    conversationsApi.get.mockResolvedValue({ messages: [message('1', 'user', 'Old')] });
    assistantApi.chat.mockResolvedValue({
      conversation: conversation('c1'),
      messages: [message('2', 'user', 'New'), message('3', 'model', 'Answer')],
    });
    const { result, callbacks } = renderChat('c1');
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.send('New'));

    expect(assistantApi.chat).toHaveBeenCalledWith({ message: 'New', conversationId: 'c1' });
    expect(result.current.messages.map((item) => item.text)).toEqual(['Old', 'New', 'Answer']);
    expect(callbacks.onCreated).not.toHaveBeenCalled();
  });

  it('keeps a failure with the chat it happened in', async () => {
    assistantApi.chat.mockImplementation(rejectWith(new ApiError(503, 'Assistant unavailable.')));
    conversationsApi.get.mockResolvedValue({ messages: [] });
    const { result, rerender } = renderChat(undefined);

    let sent;
    await act(async () => {
      sent = await result.current.send('Hello');
    });
    expect(sent).toBe(false);
    expect(result.current).toMatchObject({ sendError: 'Assistant unavailable.', isSending: false });

    rerender({ id: 'c1' });
    expect(result.current.sendError).toBeNull();
  });

  it('does not show an answer in a chat the user switched to while waiting', async () => {
    const answer = deferred();
    assistantApi.chat.mockReturnValue(answer.promise);
    conversationsApi.get.mockResolvedValue({ messages: [message('9', 'user', 'Other chat')] });
    const { result, rerender, callbacks } = renderChat(undefined);

    let sent;
    act(() => {
      sent = result.current.send('First question');
    });
    rerender({ id: 'c2' });
    expect(result.current.pendingQuestion).toBeNull();
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(async () => {
      answer.resolve({ conversation: conversation('c-new'), messages: [] });
      await sent;
    });

    expect(callbacks.onSaved).toHaveBeenCalled();
    expect(callbacks.onCreated).not.toHaveBeenCalled();
    expect(result.current.messages.map((item) => item.text)).toEqual(['Other chat']);
    expect(result.current.isSending).toBe(false);
  });
});
