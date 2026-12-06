import { describe, expect, it } from 'vitest';
import {
  CHECK_KINDS,
  HISTORY_KINDS,
  LIMITS,
  RISK_LEVELS,
  THREAT_TYPES,
  URL_KINDS,
} from './constants.js';

describe('constants', () => {
  it('offers the four check types from the brief', () => {
    expect(CHECK_KINDS).toEqual(['email', 'message', 'website', 'link']);
  });

  it('stores assistant questions alongside checks in history', () => {
    expect(HISTORY_KINDS).toEqual([...CHECK_KINDS, 'assistant']);
  });

  it('treats only website and link checks as URLs', () => {
    expect(URL_KINDS.every((kind) => CHECK_KINDS.includes(kind))).toBe(true);
    expect(URL_KINDS).toEqual(['website', 'link']);
  });

  it('includes a "none" threat type for safe content', () => {
    expect(THREAT_TYPES).toContain('none');
  });

  it('defines three risk levels', () => {
    expect(Object.values(RISK_LEVELS)).toEqual(['safe', 'suspicious', 'dangerous']);
  });

  it('is immutable', () => {
    expect(Object.isFrozen(LIMITS)).toBe(true);
    expect(Object.isFrozen(CHECK_KINDS)).toBe(true);
  });

  it('keeps stored input shorter than accepted input', () => {
    expect(LIMITS.storedInputMaxLength).toBeLessThan(LIMITS.contentMaxLength);
  });
});
