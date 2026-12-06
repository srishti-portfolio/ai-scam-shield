import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { historyApi } from '../api/services.js';
import { useHistoryFeed } from './useHistoryFeed.js';

vi.mock('../api/services.js', () => ({
  historyApi: { list: vi.fn(), remove: vi.fn(), clear: vi.fn() },
}));

const entry = (id, kind = 'email') => ({ id, kind, input: 'x', result: {}, createdAt: '' });

beforeEach(() => {
  vi.mocked(historyApi.list).mockReset();
  vi.mocked(historyApi.remove).mockReset().mockResolvedValue(null);
  vi.mocked(historyApi.clear).mockReset().mockResolvedValue(null);
});

describe('useHistoryFeed', () => {
  it('loads the first page for the chosen kind', async () => {
    historyApi.list.mockResolvedValue({ items: [entry('1')], hasMore: true });
    const { result } = renderHook(() => useHistoryFeed('email'));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.items).toEqual([entry('1')]);
    expect(result.current.hasMore).toBe(true);
    expect(historyApi.list).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'email', limit: 20 }),
    );
  });

  it('shows the loading state straight away when the filter changes', async () => {
    historyApi.list.mockResolvedValue({ items: [entry('1')], hasMore: false });
    const { result, rerender } = renderHook(({ kind }) => useHistoryFeed(kind), {
      initialProps: { kind: null },
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    historyApi.list.mockReturnValue(new Promise(() => {}));
    rerender({ kind: 'link' });
    expect(result.current.status).toBe('loading');
    expect(result.current.items).toEqual([]);
  });

  it('reports a load error', async () => {
    historyApi.list.mockRejectedValue(new Error('Offline'));
    const { result } = renderHook(() => useHistoryFeed(null));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe('Offline');
  });

  it('ignores errors from a request that was cancelled', async () => {
    let rejectFirst;
    historyApi.list.mockImplementationOnce(
      () => new Promise((_, reject) => (rejectFirst = reject)),
    );
    const { result, unmount } = renderHook(() => useHistoryFeed(null));
    unmount();
    rejectFirst(new Error('aborted'));
    await Promise.resolve();
    expect(result.current.status).toBe('loading');
  });

  it('loads more items after the ones already shown', async () => {
    historyApi.list
      .mockResolvedValueOnce({ items: [entry('1')], hasMore: true })
      .mockResolvedValueOnce({ items: [entry('2')], hasMore: false });
    const { result } = renderHook(() => useHistoryFeed(null));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.loadMore());
    expect(historyApi.list).toHaveBeenLastCalledWith({ kind: null, limit: 20, offset: 1 });
    expect(result.current.items.map((item) => item.id)).toEqual(['1', '2']);
    expect(result.current.hasMore).toBe(false);
  });

  it('keeps the items and shows an error when loading more fails', async () => {
    historyApi.list
      .mockResolvedValueOnce({ items: [entry('1')], hasMore: true })
      .mockRejectedValueOnce(new Error('Timeout'));
    const { result } = renderHook(() => useHistoryFeed(null));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.loadMore());
    expect(result.current.items).toHaveLength(1);
    expect(result.current.error).toBe('Timeout');
    expect(result.current.status).toBe('ready');
  });

  it('removes one item and clears everything', async () => {
    historyApi.list.mockResolvedValue({ items: [entry('1'), entry('2')], hasMore: true });
    const { result } = renderHook(() => useHistoryFeed(null));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.removeItem('1'));
    expect(historyApi.remove).toHaveBeenCalledWith('1');
    expect(result.current.items.map((item) => item.id)).toEqual(['2']);

    await act(() => result.current.clearAll());
    expect(historyApi.clear).toHaveBeenCalled();
    expect(result.current.items).toEqual([]);
    expect(result.current.hasMore).toBe(false);
  });
});
