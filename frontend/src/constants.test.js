import { describe, expect, it } from 'vitest';
import {
  CHECK_TYPES,
  EMPOWER_LINE,
  KIND_LABELS,
  LIMITS,
  RISK_LEVELS,
  SUGGESTED_QUESTIONS,
  THREAT_LABELS,
} from './constants.js';

describe('constants', () => {
  it('offers the four checks from the brief', () => {
    expect(CHECK_TYPES.map((type) => type.id)).toEqual(['email', 'link', 'website', 'message']);
  });

  it('gives every check the text its form needs', () => {
    for (const type of CHECK_TYPES) {
      expect(type.label).toBeTruthy();
      expect(type.inputLabel).toBeTruthy();
      expect(type.sample.length).toBeLessThanOrEqual(LIMITS.contentMaxLength);
    }
  });

  it('labels every history kind, risk level and threat type', () => {
    expect(Object.keys(KIND_LABELS)).toEqual(
      expect.arrayContaining(['email', 'link', 'website', 'message', 'assistant']),
    );
    expect(Object.keys(RISK_LEVELS)).toEqual(['safe', 'suspicious', 'dangerous']);
    expect(THREAT_LABELS.none).toBeTruthy();
  });

  it('is frozen so pages cannot change shared settings', () => {
    expect(Object.isFrozen(CHECK_TYPES)).toBe(true);
    expect(Object.isFrozen(LIMITS)).toBe(true);
  });

  it('has suggested questions and the closing line', () => {
    expect(SUGGESTED_QUESTIONS.length).toBeGreaterThan(0);
    expect(EMPOWER_LINE).toMatch(/scam/i);
  });
});
