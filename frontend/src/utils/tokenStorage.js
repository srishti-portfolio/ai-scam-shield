const KEY = 'scam-shield.session';

/**
 * Keeps the session token in sessionStorage: it is gone when the tab closes,
 * which limits how long a token on a shared computer stays usable.
 */
export const tokenStorage = Object.freeze({
  get() {
    try {
      return sessionStorage.getItem(KEY);
    } catch {
      return null;
    }
  },

  /** @param {string} token */
  set(token) {
    sessionStorage.setItem(KEY, token);
  },

  clear() {
    sessionStorage.removeItem(KEY);
  },
});
