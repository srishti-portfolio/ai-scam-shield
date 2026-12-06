import { describe, expect, it } from 'vitest';
import { SAMPLE_AI_ANALYSIS } from '../../test/fakes.js';
import { parseAiAnalysis } from './aiResult.js';

describe('parseAiAnalysis', () => {
  it('accepts a well-formed response', () => {
    expect(parseAiAnalysis(SAMPLE_AI_ANALYSIS)).toEqual(SAMPLE_AI_ANALYSIS);
  });

  it('clamps and rounds the score', () => {
    expect(parseAiAnalysis({ ...SAMPLE_AI_ANALYSIS, riskScore: 140 }).riskScore).toBe(100);
    expect(parseAiAnalysis({ ...SAMPLE_AI_ANALYSIS, riskScore: '42.6' }).riskScore).toBe(43);
  });

  it('replaces an unknown threat type with "none"', () => {
    expect(parseAiAnalysis({ ...SAMPLE_AI_ANALYSIS, threatType: 'aliens' }).threatType).toBe(
      'none',
    );
  });

  it('drops malformed red flags and prevention lists instead of failing', () => {
    const parsed = parseAiAnalysis({ ...SAMPLE_AI_ANALYSIS, redFlags: 'oops', prevention: [1, 2] });
    expect(parsed.redFlags).toEqual([]);
    expect(parsed.prevention).toEqual([]);
  });

  it('shortens overly long text', () => {
    const parsed = parseAiAnalysis({ ...SAMPLE_AI_ANALYSIS, summary: 'a'.repeat(1000) });
    expect(parsed.summary).toHaveLength(400);
  });

  it.each([
    null,
    'text',
    {},
    { ...SAMPLE_AI_ANALYSIS, summary: '' },
    { ...SAMPLE_AI_ANALYSIS, riskScore: 'high' },
  ])('returns null for an unusable response (%#)', (raw) => {
    expect(parseAiAnalysis(raw)).toBeNull();
  });
});
