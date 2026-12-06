import { describe, expect, it } from 'vitest';
import { PASSWORD_RULES, checkPassword, isStrongPassword } from './passwordPolicy.js';

describe('password policy', () => {
  it('lists the five rules the server enforces', () => {
    expect(PASSWORD_RULES.map((rule) => rule.id)).toEqual([
      'length',
      'uppercase',
      'lowercase',
      'number',
      'special',
    ]);
  });

  it('reports which rules a password meets', () => {
    const result = Object.fromEntries(checkPassword('abc1').map(({ id, met }) => [id, met]));
    expect(result).toEqual({
      length: false,
      uppercase: false,
      lowercase: true,
      number: true,
      special: false,
    });
  });

  it.each([
    ['Sh1eld!pass', true],
    ['Sh1eld!', false],
    ['sh1eld!pass', false],
    ['SH1ELD!PASS', false],
    ['Shield!pass', false],
    ['Sh1eldpass', false],
  ])('isStrongPassword(%s) is %s', (password, expected) => {
    expect(isStrongPassword(password)).toBe(expected);
  });
});
