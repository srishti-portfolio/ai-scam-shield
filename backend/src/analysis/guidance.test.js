import { describe, expect, it } from 'vitest';
import { LIMITS, THREAT_TYPES } from '../constants.js';
import {
  chooseEmpowerTip,
  getEmpowerTip,
  getEmpowerTips,
  getPreventionTips,
  inferThreatType,
  REPORTING_STEP,
  withReportingStep,
} from './guidance.js';

describe('inferThreatType', () => {
  it('picks the threat behind the heaviest finding', () => {
    const flags = [
      { id: 'urgency', weight: 15 },
      { id: 'remoteAccess', weight: 30 },
    ];
    expect(inferThreatType(flags)).toBe('tech_support');
  });

  it('falls back to phishing for findings without a mapping', () => {
    expect(inferThreatType([{ id: 'genericGreeting', weight: 5 }])).toBe('phishing');
  });

  it('returns none when nothing was found', () => {
    expect(inferThreatType([])).toBe('none');
  });

  it('does not change the order of the original list', () => {
    const flags = [
      { id: 'urgency', weight: 1 },
      { id: 'prize', weight: 2 },
    ];
    inferThreatType(flags);
    expect(flags[0].id).toBe('urgency');
  });
});

describe('guidance library', () => {
  it.each(THREAT_TYPES)('has prevention tips and an empower tip for "%s"', (type) => {
    expect(getPreventionTips(type).length).toBeGreaterThanOrEqual(2);
    expect(getEmpowerTip(type)).toMatch(/\w+/);
  });

  it('falls back to general advice for unknown types', () => {
    expect(getPreventionTips('unknown')).toEqual(getPreventionTips('none'));
    expect(getEmpowerTip('unknown')).toBe(getEmpowerTip('none'));
  });

  it.each(THREAT_TYPES)('has enough different empower tips for "%s" to rotate', (type) => {
    const tips = getEmpowerTips(type);
    expect(new Set(tips).size).toBe(tips.length);
    expect(tips.length).toBeGreaterThan(LIMITS.recentTipsToAvoid);
    expect(tips[0]).toBe(getEmpowerTip(type));
  });
});

describe('chooseEmpowerTip', () => {
  const first = () => 0;

  it('uses the preferred (AI) tip when the user has not seen it', () => {
    expect(chooseEmpowerTip({ preferred: 'AI tip', threatType: 'phishing', random: first })).toBe(
      'AI tip',
    );
  });

  it('replaces a tip the user saw recently with a fresh one', () => {
    const recentTips = ['AI tip', getEmpowerTip('phishing')];
    const tip = chooseEmpowerTip({ preferred: 'AI tip', threatType: 'phishing', recentTips });
    expect(recentTips).not.toContain(tip);
    expect(getEmpowerTips('phishing')).toContain(tip);
  });

  it('gives a different tip on each of several checks in a row', () => {
    const recentTips = [];
    for (let check = 0; check < LIMITS.recentTipsToAvoid; check += 1) {
      const tip = chooseEmpowerTip({ threatType: 'malware', recentTips, random: first });
      expect(recentTips).not.toContain(tip);
      recentTips.unshift(tip);
    }
  });

  it('picks at random among the fresh tips', () => {
    const pool = getEmpowerTips('none');
    expect(chooseEmpowerTip({ threatType: 'none', random: () => 0.999 })).toBe(pool.at(-1));
  });

  it('still returns a tip when every one was seen', () => {
    const pool = getEmpowerTips('none');
    expect(pool).toContain(chooseEmpowerTip({ threatType: 'none', recentTips: pool }));
  });
});

describe('withReportingStep', () => {
  it('adds the reporting step to risky results', () => {
    expect(withReportingStep(['Do not click.'], 'dangerous')).toEqual([
      'Do not click.',
      REPORTING_STEP,
    ]);
  });

  it('does not add it to safe results', () => {
    expect(withReportingStep(['Stay alert.'], 'safe')).toEqual(['Stay alert.']);
  });

  it('never duplicates it', () => {
    expect(withReportingStep([REPORTING_STEP], 'suspicious')).toEqual([REPORTING_STEP]);
  });

  it('mentions the national cybercrime portal and helpline', () => {
    expect(REPORTING_STEP).toMatch(/cybercrime\.gov\.in/);
    expect(REPORTING_STEP).toMatch(/1930/);
  });
});
