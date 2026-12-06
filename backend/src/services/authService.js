import { isUniqueViolation, toPublicUser } from '../repositories/userRepository.js';
import { HttpError } from '../utils/httpError.js';

const EMAIL_TAKEN_MESSAGE = 'An account with this email already exists.';
const INVALID_LOGIN_MESSAGE = 'Invalid email or password.';

/**
 * Sign-up and sign-in.
 *
 * @param {{
 *   users: ReturnType<import('../repositories/userRepository.js').createUserRepository>,
 *   passwords: ReturnType<import('../utils/passwords.js').createPasswordHasher>,
 *   tokens: ReturnType<import('../utils/tokens.js').createTokenService>
 * }} deps
 */
export function createAuthService({ users, passwords, tokens }) {
  const toSession = (user) => ({ token: tokens.sign(user), user: toPublicUser(user) });

  return {
    /** @param {{ name: string, email: string, password: string }} input */
    async signup({ name, email, password }) {
      if (await users.findByEmail(email)) throw HttpError.conflict(EMAIL_TAKEN_MESSAGE);

      const passwordHash = await passwords.hash(password);
      try {
        return toSession(await users.create({ name, email, passwordHash }));
      } catch (error) {
        // Two sign-ups with the same email at the same moment.
        if (isUniqueViolation(error)) throw HttpError.conflict(EMAIL_TAKEN_MESSAGE);
        throw error;
      }
    },

    /** @param {{ email: string, password: string }} input */
    async login({ email, password }) {
      const user = await users.findByEmail(email);
      const isValid = user
        ? await passwords.verify(password, user.passwordHash)
        : await passwords.verifyAgainstDummy(password);

      if (!isValid) throw HttpError.unauthorized(INVALID_LOGIN_MESSAGE);
      return toSession(user);
    },
  };
}
