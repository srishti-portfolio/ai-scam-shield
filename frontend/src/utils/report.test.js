import { describe, expect, it } from 'vitest';
import { describeSources } from './report.js';

describe('describeSources', () => {
  it('mentions Gemini when the AI took part', () => {
    expect(describeSources({ ai: true, safeBrowsing: 'skipped' })).toBe(
      'Analysed by Google Gemini together with our rule-based checks.',
    );
  });

  it('says when only the rule-based checks ran', () => {
    expect(describeSources({ ai: false, safeBrowsing: 'unavailable' })).toMatch(
      /rule-based checks only\.$/,
    );
  });

  it('adds the Safe Browsing result when there is one', () => {
    expect(describeSources({ ai: true, safeBrowsing: 'flagged' })).toMatch(
      /lists this link as dangerous/,
    );
    expect(describeSources({ ai: true, safeBrowsing: 'clean' })).toMatch(/found no match/);
  });
});
