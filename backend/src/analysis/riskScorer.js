import { RISK_LEVELS } from '../constants.js';

export const RISK_THRESHOLDS = Object.freeze({ suspicious: 30, dangerous: 65 });

/** Share of the final score that comes from the AI when it is available. */
const AI_WEIGHT = 0.6;

/** A link on Google's blocklist is dangerous whatever else we find. */
const BLOCKLISTED_MIN_SCORE = 95;

const clamp = (value) => Math.min(100, Math.max(0, Math.round(value)));

/**
 * @param {number} score 0–100
 * @returns {'safe' | 'suspicious' | 'dangerous'}
 */
export function toRiskLevel(score) {
  if (score >= RISK_THRESHOLDS.dangerous) return RISK_LEVELS.DANGEROUS;
  if (score >= RISK_THRESHOLDS.suspicious) return RISK_LEVELS.SUSPICIOUS;
  return RISK_LEVELS.SAFE;
}

/**
 * Blends the rule-based score with the AI score. The rules keep the result
 * grounded in evidence; the AI adds understanding of context and intent.
 *
 * @param {{ heuristicScore: number, aiScore?: number | null, blocklisted?: boolean }} scores
 * @returns {number} final score 0–100
 */
export function combineRiskScores({ heuristicScore, aiScore = null, blocklisted = false }) {
  const blended =
    aiScore === null ? heuristicScore : aiScore * AI_WEIGHT + heuristicScore * (1 - AI_WEIGHT);
  return clamp(blocklisted ? Math.max(blended, BLOCKLISTED_MIN_SCORE) : blended);
}
