import { describe, expect, it } from 'vitest';
import {
  createFakeGemini,
  createFakeSafeBrowsing,
  SAMPLE_AI_ANALYSIS,
  silentLogger,
} from '../../test/fakes.js';
import { createTtlCache } from '../utils/ttlCache.js';
import { createScamAnalyzer } from './scamAnalyzer.js';

function setup({ gemini = createFakeGemini(), safeBrowsing = createFakeSafeBrowsing() } = {}) {
  const analyzer = createScamAnalyzer({
    gemini,
    safeBrowsing,
    cache: createTtlCache(),
    logger: silentLogger,
  });
  return { analyzer, gemini, safeBrowsing };
}

const SCAM_SMS = 'Urgent: share the OTP to unblock your account at http://sbi-kyc.xyz';

describe('createScamAnalyzer', () => {
  it('combines rules, Safe Browsing and AI into one report', async () => {
    const { analyzer, gemini, safeBrowsing } = setup();
    const report = await analyzer.analyze({ kind: 'message', content: SCAM_SMS });

    expect(report.detect.level).toBe('dangerous');
    expect(report.sources).toEqual({ ai: true, safeBrowsing: 'clean' });
    expect(safeBrowsing.check).toHaveBeenCalledWith(['http://sbi-kyc.xyz/']);

    const request = gemini.generateJson.mock.calls[0][0];
    expect(request.prompt).toContain(SCAM_SMS);
    expect(request.prompt).toContain('Asks you to share a password, OTP or PIN');
  });

  it('serves repeat checks from the cache', async () => {
    const { analyzer, gemini } = setup();
    const first = await analyzer.analyze({ kind: 'message', content: SCAM_SMS });
    const second = await analyzer.analyze({ kind: 'message', content: SCAM_SMS });

    expect(second).toEqual(first);
    expect(gemini.generateJson).toHaveBeenCalledTimes(1);
  });

  it('keeps the AI’s empower tip when the user has not seen it', async () => {
    const { analyzer } = setup();
    const report = await analyzer.analyze({ kind: 'message', content: SCAM_SMS });
    expect(report.empower.tip).toBe(SAMPLE_AI_ANALYSIS.empowerTip);
  });

  it('shows a new empower tip when the same check is repeated', async () => {
    const { analyzer, gemini } = setup();
    const first = await analyzer.analyze({ kind: 'message', content: SCAM_SMS });
    const second = await analyzer.analyze({
      kind: 'message',
      content: SCAM_SMS,
      recentTips: [first.empower.tip],
    });

    expect(second.empower.tip).not.toBe(first.empower.tip);
    expect(second.detect).toEqual(first.detect);
    expect(gemini.generateJson).toHaveBeenCalledTimes(1);
  });

  it('caches separately per check type', async () => {
    const { analyzer, gemini } = setup();
    await analyzer.analyze({ kind: 'message', content: 'example.com' });
    await analyzer.analyze({ kind: 'website', content: 'example.com' });
    expect(gemini.generateJson).toHaveBeenCalledTimes(2);
  });

  it('falls back to rules when Gemini fails, and retries next time', async () => {
    const gemini = createFakeGemini();
    gemini.generateJson.mockRejectedValueOnce(new Error('quota exceeded'));
    const { analyzer } = setup({ gemini });

    const fallback = await analyzer.analyze({ kind: 'message', content: SCAM_SMS });
    expect(fallback.sources.ai).toBe(false);
    expect(fallback.detect.level).toBe('dangerous');

    const retried = await analyzer.analyze({ kind: 'message', content: SCAM_SMS });
    expect(retried.sources.ai).toBe(true);
    expect(gemini.generateJson).toHaveBeenCalledTimes(2);
  });

  it('ignores a malformed AI response', async () => {
    const { analyzer } = setup({ gemini: createFakeGemini({ json: { nonsense: true } }) });
    const report = await analyzer.analyze({ kind: 'message', content: 'hello' });
    expect(report.sources.ai).toBe(false);
    expect(report.detect.level).toBe('safe');
  });
});
