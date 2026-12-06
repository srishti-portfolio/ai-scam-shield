import { describe, expect, it } from 'vitest';
import {
  MESSAGES,
  validateEmail,
  validateLogin,
  validateName,
  validateNewPassword,
  validatePasswordChange,
  validateSignup,
} from './validators.js';

const STRONG = 'Sh1eld!pass';

describe('field validators', () => {
  it.each([
    ['', MESSAGES.nameRequired],
    ['A', MESSAGES.nameInvalid],
    ['Robert<script>', MESSAGES.nameInvalid],
    ['x'.repeat(81), MESSAGES.nameInvalid],
    ["Anne-Marie O'Neil", null],
    ['Zoë Ñúñez', null],
  ])('validateName(%j) → %j', (name, expected) => {
    expect(validateName(name)).toBe(expected);
  });

  it.each([
    ['asha@example.com', null],
    [' asha@example.com ', null],
    ['asha@example', MESSAGES.emailInvalid],
    ['asha example.com', MESSAGES.emailInvalid],
  ])('validateEmail(%j) → %j', (email, expected) => {
    expect(validateEmail(email)).toBe(expected);
  });

  it('requires a strong new password', () => {
    expect(validateNewPassword('weak')).toBe(MESSAGES.passwordWeak);
    expect(validateNewPassword(STRONG)).toBeNull();
  });
});

describe('form validators', () => {
  it('validates the login form', () => {
    expect(validateLogin({ email: 'bad', password: '' })).toEqual({
      email: MESSAGES.emailInvalid,
      password: MESSAGES.passwordRequired,
    });
    expect(validateLogin({ email: 'asha@example.com', password: 'anything' })).toEqual({});
  });

  it('refuses sign-up without accepting the privacy policy', () => {
    const values = { name: 'Asha Rao', email: 'asha@example.com', password: STRONG };
    expect(validateSignup({ ...values, acceptPrivacy: false })).toEqual({
      acceptPrivacy: MESSAGES.privacyRequired,
    });
    expect(validateSignup({ ...values, acceptPrivacy: true })).toEqual({});
  });

  it('validates a password change', () => {
    expect(
      validatePasswordChange({ currentPassword: '', newPassword: STRONG, confirmPassword: 'x' }),
    ).toEqual({
      currentPassword: MESSAGES.passwordRequired,
      confirmPassword: MESSAGES.passwordMismatch,
    });
    expect(
      validatePasswordChange({
        currentPassword: 'old',
        newPassword: STRONG,
        confirmPassword: STRONG,
      }),
    ).toEqual({});
  });
});
