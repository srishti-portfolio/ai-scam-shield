import { describe, expect, it, vi } from 'vitest';
import { tokenStorage } from './tokenStorage.js';

describe('tokenStorage', () => {
  it('stores, reads and clears the token in sessionStorage', () => {
    expect(tokenStorage.get()).toBeNull();
    tokenStorage.set('abc.def.ghi');
    expect(sessionStorage.getItem('scam-shield.session')).toBe('abc.def.ghi');
    expect(tokenStorage.get()).toBe('abc.def.ghi');
    tokenStorage.clear();
    expect(tokenStorage.get()).toBeNull();
  });

  it('returns null when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(tokenStorage.get()).toBeNull();
  });
});
