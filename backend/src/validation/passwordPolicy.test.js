import { describe, expect, it } from 'vitest';
import { getFailedPasswordRules, isStrongPassword, PASSWORD_RULES } from './passwordPolicy.js';

describe('password policy', () => {
  it('accepts a password that meets every rule', () => {
    expect(isStrongPassword('Shield#2024')).toBe(true);
    expect(getFailedPasswordRules('Shield#2024')).toEqual([]);
  });

  it.each([
    ['Sh#1abc', 'length'],
    ['shield#2024', 'uppercase'],
    ['SHIELD#2024', 'lowercase'],
    ['Shield#abcd', 'number'],
    ['Shield2024a', 'special'],
  ])('flags "%s" for the %s rule', (password, rule) => {
    expect(getFailedPasswordRules(password)).toEqual([rule]);
    expect(isStrongPassword(password)).toBe(false);
  });

  it('reports every failed rule for an empty password', () => {
    expect(getFailedPasswordRules('')).toEqual(PASSWORD_RULES.map((rule) => rule.id));
  });

  it('counts spaces and symbols as special characters', () => {
    expect(isStrongPassword('Shield 2024')).toBe(true);
  });
});
