import { useCallback, useEffect, useState } from 'react';
import { historyApi } from '../api/services.js';
import { LIMITS } from '../constants.js';

const emptyFeed = { items: [], hasMore: false, status: 'loading', error: null };

/**
 * Loads the user's history page by page, with an optional kind filter.
 * The feed remembers which filter it was loaded for, so switching filters
 * shows the loading state straight away without an extra render.
 *
 * @param {string | null} kind - null for every kind
 */
export function useHistoryFeed(kind) {
  const [feed, setFeed] = useState({ ...emptyFeed, kind });

  useEffect(() => {
    const controller = new AbortController();
    historyApi
      .list({ kind, limit: LIMITS.historyPageSize, signal: controller.signal })
      .then(({ items, hasMore }) => setFeed({ kind, items, hasMore, status: 'ready', error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) {
          setFeed({ ...emptyFeed, kind, status: 'error', error: error.message });
        }
      });
    return () => controller.abort();
  }, [kind]);

  const current = feed.kind === kind ? feed : { ...emptyFeed, kind };
  const loadedCount = current.items.length;

  const loadMore = useCallback(async () => {
    setFeed((previous) => ({ ...previous, status: 'loadingMore', error: null }));
    try {
      const page = await historyApi.list({
        kind,
        limit: LIMITS.historyPageSize,
        offset: loadedCount,
      });
      setFeed((previous) => ({
        ...previous,
        items: [...previous.items, ...page.items],
        hasMore: page.hasMore,
        status: 'ready',
      }));
    } catch (error) {
      setFeed((previous) => ({ ...previous, status: 'ready', error: error.message }));
    }
  }, [kind, loadedCount]);

  const removeItem = useCallback(async (id) => {
    await historyApi.remove(id);
    setFeed((previous) => ({
      ...previous,
      items: previous.items.filter((item) => item.id !== id),
    }));
  }, []);

  const clearAll = useCallback(async () => {
    await historyApi.clear();
    setFeed((previous) => ({
      ...previous,
      items: [],
      hasMore: false,
      status: 'ready',
      error: null,
    }));
  }, []);

  return {
    items: current.items,
    hasMore: current.hasMore,
    status: current.status,
    error: current.error,
    loadMore,
    removeItem,
    clearAll,
  };
}
