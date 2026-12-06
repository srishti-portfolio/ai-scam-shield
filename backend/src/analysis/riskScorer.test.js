import { describe, expect, it } from 'vitest';
import { combineRiskScores, RISK_THRESHOLDS, toRiskLevel } from './riskScorer.js';

describe('toRiskLevel', () => {
  it.each([
    [0, 'safe'],
    [RISK_THRESHOLDS.suspicious - 1, 'safe'],
    [RISK_THRESHOLDS.suspicious, 'suspicious'],
    [RISK_THRESHOLDS.dangerous - 1, 'suspicious'],
    [RISK_THRESHOLDS.dangerous, 'dangerous'],
    [100, 'dangerous'],
  ])('score %i is %s', (score, level) => {
    expect(toRiskLevel(score)).toBe(level);
  });
});

describe('combineRiskScores', () => {
  it('uses the rule score alone when the AI is unavailable', () => {
    expect(combineRiskScores({ heuristicScore: 40 })).toBe(40);
  });

  it('weights the AI score at 60%', () => {
    expect(combineRiskScores({ heuristicScore: 0, aiScore: 100 })).toBe(60);
    expect(combineRiskScores({ heuristicScore: 50, aiScore: 80 })).toBe(68);
  });

  it('treats a blocklisted link as dangerous whatever the other scores', () => {
    expect(combineRiskScores({ heuristicScore: 0, aiScore: 0, blocklisted: true })).toBe(95);
  });

  it('keeps the result between 0 and 100', () => {
    expect(combineRiskScores({ heuristicScore: 150, aiScore: 120 })).toBe(100);
    expect(combineRiskScores({ heuristicScore: -10 })).toBe(0);
  });
});
