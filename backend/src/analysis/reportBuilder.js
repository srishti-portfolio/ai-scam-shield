import { RISK_LEVELS } from '../constants.js';
import {
  getEmpowerTip,
  getPreventionTips,
  inferThreatType,
  withReportingStep,
} from './guidance.js';
import { combineRiskScores, toRiskLevel } from './riskScorer.js';

const MAX_RED_FLAGS = 8;

const FALLBACK_SUMMARIES = {
  [RISK_LEVELS.DANGEROUS]: 'This shows several strong signs of a scam. Do not engage with it.',
  [RISK_LEVELS.SUSPICIOUS]:
    'This has some warning signs. Verify it through an official channel before acting.',
  [RISK_LEVELS.SAFE]: 'No clear warning signs were found, but stay alert to unexpected requests.',
};

function toBlocklistFlag(safeBrowsing) {
  if (safeBrowsing.status !== 'flagged') return [];
  return [
    {
      id: 'safeBrowsing',
      weight: 100,
      title: 'Flagged as dangerous by Google Safe Browsing',
      evidence: safeBrowsing.matches.join(', '),
      explanation: 'Google has listed this link as a known phishing or malware site.',
    },
  ];
}

/** Rule findings come first (they are certain), then AI findings with new titles. */
function mergeRedFlags(ruleFlags, aiFlags) {
  const seen = new Set();
  return [...ruleFlags, ...aiFlags]
    .map(({ title, evidence, explanation }) => ({ title, evidence, explanation }))
    .filter((flag) => {
      const key = flag.title.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_RED_FLAGS);
}

function resolveThreatType(level, ai, ruleFlags) {
  if (level === RISK_LEVELS.SAFE) return 'none';
  return ai?.threatType ?? inferThreatType(ruleFlags);
}

/** AI guidance when available, otherwise the built-in library. */
function resolveGuidance(ai, threatType, level) {
  const steps = ai?.prevention.length ? ai.prevention : getPreventionTips(threatType);
  return {
    steps: withReportingStep(steps, level),
    tip: ai?.empowerTip ?? getEmpowerTip(threatType),
  };
}

/**
 * Turns the three signals (rules, Safe Browsing, AI) into the four parts of a
 * report: detect, explain, prevent and empower. Works without the AI.
 *
 * @param {{
 *   heuristics: { flags: Array<object>, score: number },
 *   safeBrowsing: { status: string, matches: string[] },
 *   ai: ReturnType<import('./aiResult.js').parseAiAnalysis>
 * }} signals
 */
export function buildReport({ heuristics, safeBrowsing, ai }) {
  const ruleFlags = [...toBlocklistFlag(safeBrowsing), ...heuristics.flags];
  const score = combineRiskScores({
    heuristicScore: heuristics.score,
    aiScore: ai?.riskScore ?? null,
    blocklisted: safeBrowsing.status === 'flagged',
  });
  const level = toRiskLevel(score);
  const threatType = resolveThreatType(level, ai, ruleFlags);
  const { steps, tip } = resolveGuidance(ai, threatType, level);

  return {
    detect: { level, score, threatType, summary: ai?.summary ?? FALLBACK_SUMMARIES[level] },
    explain: { redFlags: mergeRedFlags(ruleFlags, ai?.redFlags ?? []) },
    prevent: { steps },
    empower: { tip },
    sources: { ai: Boolean(ai), safeBrowsing: safeBrowsing.status },
  };
}
