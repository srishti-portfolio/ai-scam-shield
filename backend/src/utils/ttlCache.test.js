import { describe, expect, it } from 'vitest';
import { createTtlCache } from './ttlCache.js';

function createClock(start = 0) {
  let time = start;
  return { now: () => time, advance: (ms) => (time += ms) };
}

describe('createTtlCache', () => {
  it('returns stored values', () => {
    const cache = createTtlCache();
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    expect(cache.get('missing')).toBeUndefined();
  });

  it('expires entries after the TTL', () => {
    const clock = createClock();
    const cache = createTtlCache({ ttlMs: 100, now: clock.now });
    cache.set('a', 1);
    clock.advance(99);
    expect(cache.get('a')).toBe(1);
    clock.advance(1);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('evicts the least recently used entry when full', () => {
    const cache = createTtlCache({ maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.get('a');
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.get('c')).toBe(3);
  });

  it('overwrites an existing key without growing', () => {
    const cache = createTtlCache();
    cache.set('a', 1);
    cache.set('a', 2);
    expect(cache.get('a')).toBe(2);
    expect(cache.size).toBe(1);
  });
});
