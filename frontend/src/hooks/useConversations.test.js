import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { conversationsApi } from '../api/services.js';
import { rejectWith } from '../test/helpers.jsx';
import { useConversations } from './useConversations.js';

vi.mock('../api/services.js', () => ({
  conversationsApi: { list: vi.fn(), remove: vi.fn() },
}));

const conversation = (id, title = `Chat ${id}`) => ({ id, title, updatedAt: '' });

beforeEach(() => {
  vi.mocked(conversationsApi.list).mockReset();
  vi.mocked(conversationsApi.remove).mockReset().mockResolvedValue(null);
});

describe('useConversations', () => {
  it('loads the saved conversations', async () => {
    conversationsApi.list.mockResolvedValue({ items: [conversation('c1')] });
    const { result } = renderHook(() => useConversations());

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.items).toEqual([conversation('c1')]);
  });

  it('reports when the list cannot be loaded', async () => {
    conversationsApi.list.mockImplementation(rejectWith(new ApiError(500, 'Server error.')));
    const { result } = renderHook(() => useConversations());
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe('Server error.');
  });

  it('stops loading when the page closes', () => {
    conversationsApi.list.mockImplementation(
      (options) =>
        new Promise((_resolve, reject) =>
          options.signal.addEventListener('abort', () => reject(new Error('aborted'))),
        ),
    );
    const { unmount } = renderHook(() => useConversations());
    unmount();
    expect(conversationsApi.list.mock.calls[0][0].signal.aborted).toBe(true);
  });

  it('moves a new or updated conversation to the top', async () => {
    conversationsApi.list.mockResolvedValue({ items: [conversation('c1'), conversation('c2')] });
    const { result } = renderHook(() => useConversations());
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => result.current.touch(conversation('c2', 'Renamed')));
    expect(result.current.items.map((item) => item.title)).toEqual(['Renamed', 'Chat c1']);

    act(() => result.current.touch(conversation('c3')));
    expect(result.current.items.map((item) => item.id)).toEqual(['c3', 'c2', 'c1']);
  });

  it('deletes a conversation', async () => {
    conversationsApi.list.mockResolvedValue({ items: [conversation('c1'), conversation('c2')] });
    const { result } = renderHook(() => useConversations());
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.remove('c1'));
    expect(conversationsApi.remove).toHaveBeenCalledWith('c1');
    expect(result.current.items.map((item) => item.id)).toEqual(['c2']);
  });
});
