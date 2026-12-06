import { describe, expect, it } from 'vitest';
import { SAMPLE_AI_ANALYSIS } from '../../test/fakes.js';
import { REPORTING_STEP } from './guidance.js';
import { buildReport } from './reportBuilder.js';

const urgencyFlag = {
  id: 'urgency',
  weight: 15,
  title: 'Pressures you to act quickly',
  evidence: 'act now',
  explanation: 'Panic.',
};
const clean = { status: 'clean', matches: [] };
const noFindings = { flags: [], score: 0 };

describe('buildReport', () => {
  it('returns the four sections: detect, explain, prevent, empower', () => {
    const report = buildReport({
      heuristics: noFindings,
      safeBrowsing: clean,
      ai: SAMPLE_AI_ANALYSIS,
    });
    expect(Object.keys(report)).toEqual(['detect', 'explain', 'prevent', 'empower', 'sources']);
    expect(report.detect).toEqual({
      level: 'suspicious',
      score: 54,
      threatType: 'phishing',
      summary: SAMPLE_AI_ANALYSIS.summary,
    });
    expect(report.empower.tip).toBe(SAMPLE_AI_ANALYSIS.empowerTip);
    expect(report.sources).toEqual({ ai: true, safeBrowsing: 'clean' });
  });

  it('lists rule findings before AI findings and drops internal fields', () => {
    const report = buildReport({
      heuristics: { flags: [urgencyFlag], score: 15 },
      safeBrowsing: clean,
      ai: SAMPLE_AI_ANALYSIS,
    });
    expect(report.explain.redFlags[0]).toEqual({
      title: urgencyFlag.title,
      evidence: 'act now',
      explanation: 'Panic.',
    });
    expect(report.explain.redFlags[1].title).toBe('Fake bank link');
  });

  it('removes duplicate red flags with the same title', () => {
    const aiDuplicate = {
      ...SAMPLE_AI_ANALYSIS,
      redFlags: [{ ...urgencyFlag, title: 'PRESSURES you to act quickly' }],
    };
    const report = buildReport({
      heuristics: { flags: [urgencyFlag], score: 15 },
      safeBrowsing: clean,
      ai: aiDuplicate,
    });
    expect(report.explain.redFlags).toHaveLength(1);
  });

  it('still produces a full report when the AI is unavailable', () => {
    const report = buildReport({
      heuristics: { flags: [urgencyFlag], score: 40 },
      safeBrowsing: clean,
      ai: null,
    });
    expect(report.detect).toMatchObject({
      level: 'suspicious',
      score: 40,
      threatType: 'social_engineering',
    });
    expect(report.detect.summary).toMatch(/warning signs/);
    expect(report.prevent.steps.length).toBeGreaterThan(1);
    expect(report.prevent.steps).toContain(REPORTING_STEP);
    expect(report.empower.tip).toMatch(/\w+/);
    expect(report.sources.ai).toBe(false);
  });

  it('marks a Safe Browsing match as dangerous and lists it first', () => {
    const report = buildReport({
      heuristics: noFindings,
      safeBrowsing: { status: 'flagged', matches: ['http://bad.example/'] },
      ai: null,
    });
    expect(report.detect.level).toBe('dangerous');
    expect(report.detect.score).toBe(95);
    expect(report.detect.threatType).toBe('malware');
    expect(report.explain.redFlags[0].evidence).toBe('http://bad.example/');
  });

  it('reports safe content without a threat type or reporting step', () => {
    const report = buildReport({
      heuristics: noFindings,
      safeBrowsing: { status: 'skipped', matches: [] },
      ai: null,
    });
    expect(report.detect).toMatchObject({ level: 'safe', threatType: 'none' });
    expect(report.explain.redFlags).toEqual([]);
    expect(report.prevent.steps).not.toContain(REPORTING_STEP);
  });

  it('uses library tips when the AI gives no prevention steps', () => {
    const ai = { ...SAMPLE_AI_ANALYSIS, riskScore: 100, prevention: [] };
    const report = buildReport({ heuristics: { flags: [], score: 100 }, safeBrowsing: clean, ai });
    expect(report.prevent.steps[0]).toMatch(/Do not click/);
  });
});
