import { useCallback, useEffect, useState } from 'react';
import { conversationsApi } from '../api/services.js';

/**
 * The user's saved assistant conversations, most recently active first.
 */
export function useConversations() {
  const [state, setState] = useState({ items: [], status: 'loading', error: null });

  useEffect(() => {
    const controller = new AbortController();
    conversationsApi
      .list({ signal: controller.signal })
      .then(({ items }) => setState({ items, status: 'ready', error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({ items: [], status: 'error', error: error.message });
        }
      });
    return () => controller.abort();
  }, []);

  /** Puts a new or just-updated conversation at the top of the list. */
  const touch = useCallback((conversation) => {
    setState((previous) => ({
      ...previous,
      items: [conversation, ...previous.items.filter((item) => item.id !== conversation.id)],
    }));
  }, []);

  const remove = useCallback(async (id) => {
    await conversationsApi.remove(id);
    setState((previous) => ({
      ...previous,
      items: previous.items.filter((item) => item.id !== id),
    }));
  }, []);

  return { ...state, touch, remove };
}
