import { isStrongPassword } from './passwordPolicy.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_PATTERN = /^[\p{L}\p{M}' .-]+$/u;

export const MESSAGES = Object.freeze({
  nameRequired: 'Enter your name.',
  nameInvalid: 'Use 2–80 letters, spaces, apostrophes, dots or hyphens.',
  emailInvalid: 'Enter a valid email address.',
  passwordRequired: 'Enter your password.',
  passwordWeak:
    'Use at least 8 characters with an uppercase letter, a lowercase letter, a number and a special character.',
  passwordMismatch: 'Passwords do not match.',
  privacyRequired: 'Please accept the privacy policy to create your account.',
});

/** @returns {string | null} an error message, or null when valid */
export function validateName(name) {
  const trimmed = name.trim();
  if (!trimmed) return MESSAGES.nameRequired;
  if (trimmed.length < 2 || trimmed.length > 80 || !NAME_PATTERN.test(trimmed))
    return MESSAGES.nameInvalid;
  return null;
}

export function validateEmail(email) {
  return EMAIL_PATTERN.test(email.trim()) ? null : MESSAGES.emailInvalid;
}

export function validateNewPassword(password) {
  return isStrongPassword(password) ? null : MESSAGES.passwordWeak;
}

/** Drops fields without errors, so `{}` means the form is valid. */
function compact(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

/** @param {{ email: string, password: string }} values */
export function validateLogin({ email, password }) {
  return compact({
    email: validateEmail(email),
    password: password ? null : MESSAGES.passwordRequired,
  });
}

/** @param {{ name: string, email: string, password: string, acceptPrivacy: boolean }} values */
export function validateSignup({ name, email, password, acceptPrivacy }) {
  return compact({
    name: validateName(name),
    email: validateEmail(email),
    password: validateNewPassword(password),
    acceptPrivacy: acceptPrivacy ? null : MESSAGES.privacyRequired,
  });
}

/** @param {{ currentPassword: string, newPassword: string, confirmPassword: string }} values */
export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  return compact({
    currentPassword: currentPassword ? null : MESSAGES.passwordRequired,
    newPassword: validateNewPassword(newPassword),
    confirmPassword: newPassword === confirmPassword ? null : MESSAGES.passwordMismatch,
  });
}
