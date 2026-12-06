/**
 * A small in-memory cache with a time-to-live and a size cap (least recently
 * used entries are evicted first). Used to avoid repeat AI calls when the
 * same content is checked again within a few minutes.
 *
 * @param {{ maxEntries?: number, ttlMs?: number, now?: () => number }} [options]
 */
export function createTtlCache({ maxEntries = 200, ttlMs = 10 * 60_000, now = Date.now } = {}) {
  const store = new Map();

  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) return undefined;
      store.delete(key);
      if (entry.expiresAt <= now()) return undefined;
      store.set(key, entry);
      return entry.value;
    },

    set(key, value) {
      store.delete(key);
      store.set(key, { value, expiresAt: now() + ttlMs });
      while (store.size > maxEntries) {
        store.delete(store.keys().next().value);
      }
    },

    get size() {
      return store.size;
    },
  };
}
