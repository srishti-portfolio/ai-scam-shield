import { createHash } from 'node:crypto';
import { parseAiAnalysis } from '../analysis/aiResult.js';
import { chooseEmpowerTip } from '../analysis/guidance.js';
import { analyzeHeuristics } from '../analysis/heuristics.js';
import {
  ANALYSIS_RESPONSE_SCHEMA,
  ANALYSIS_SYSTEM_INSTRUCTION,
  buildAnalysisPrompt,
} from '../analysis/prompts.js';
import { buildReport } from '../analysis/reportBuilder.js';

/** Cache keys are hashes, so the cache never holds the raw content as a key. */
const cacheKey = (kind, content) => `${kind}:${createHash('sha256').update(content).digest('hex')}`;

/**
 * Swaps the Empower tip for one the user has not seen recently. Runs after
 * the cache, so a repeated check still gets a new tip.
 */
function withFreshTip(report, recentTips, random) {
  const tip = chooseEmpowerTip({
    preferred: report.empower.tip,
    threatType: report.detect.threatType,
    recentTips,
    random,
  });
  return { ...report, empower: { tip } };
}

/**
 * Runs the full scam check: rule engine, Safe Browsing and Gemini in
 * parallel, then combines them into one report.
 *
 * @param {{
 *   gemini: ReturnType<import('./geminiClient.js').createGeminiClient>,
 *   safeBrowsing: ReturnType<import('./safeBrowsingClient.js').createSafeBrowsingClient>,
 *   cache: ReturnType<import('../utils/ttlCache.js').createTtlCache>,
 *   logger?: Pick<Console, 'warn'>,
 *   random?: () => number
 * }} deps
 */
export function createScamAnalyzer({
  gemini,
  safeBrowsing,
  cache,
  logger = console,
  random = Math.random,
}) {
  async function askAi(kind, content, heuristics) {
    try {
      const raw = await gemini.generateJson({
        systemInstruction: ANALYSIS_SYSTEM_INSTRUCTION,
        prompt: buildAnalysisPrompt({
          kind,
          content,
          ruleFindings: heuristics.flags.map((flag) => flag.title),
        }),
        schema: ANALYSIS_RESPONSE_SCHEMA,
      });
      return parseAiAnalysis(raw);
    } catch (error) {
      logger.warn(`AI analysis unavailable: ${error.message}`);
      return null;
    }
  }

  return {
    /**
     * @param {{ kind: string, content: string, recentTips?: string[] }} input
     *   recentTips: Empower tips from the user's latest checks, newest first
     * @returns {Promise<ReturnType<typeof buildReport>>}
     */
    async analyze({ kind, content, recentTips = [] }) {
      const key = cacheKey(kind, content);
      const cached = cache.get(key);
      if (cached) return withFreshTip(cached, recentTips, random);

      const heuristics = analyzeHeuristics({ kind, content });
      const [ai, safeBrowsingResult] = await Promise.all([
        askAi(kind, content, heuristics),
        safeBrowsing.check(heuristics.urls),
      ]);

      const report = buildReport({ heuristics, safeBrowsing: safeBrowsingResult, ai });
      // Only complete reports are cached, so a temporary AI outage is retried next time.
      if (ai) cache.set(key, report);
      return withFreshTip(report, recentTips, random);
    },
  };
}
