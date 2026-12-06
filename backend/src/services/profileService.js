import { isUniqueViolation, toPublicUser } from '../repositories/userRepository.js';
import { HttpError } from '../utils/httpError.js';

const EMAIL_TAKEN_MESSAGE = 'Another account already uses this email.';
const WRONG_PASSWORD_MESSAGE = 'Your current password is incorrect.';

/**
 * Viewing and editing the signed-in user's own account. Every method takes
 * the user loaded by the auth middleware, so a user can only change themself.
 *
 * @param {{
 *   users: ReturnType<import('../repositories/userRepository.js').createUserRepository>,
 *   passwords: ReturnType<import('../utils/passwords.js').createPasswordHasher>,
 *   tokens: ReturnType<import('../utils/tokens.js').createTokenService>
 * }} deps
 */
export function createProfileService({ users, passwords, tokens }) {
  async function requirePassword(user, currentPassword) {
    const isValid = await passwords.verify(currentPassword, user.passwordHash);
    if (!isValid) throw HttpError.badRequest(WRONG_PASSWORD_MESSAGE);
  }

  async function ensureEmailAvailable(email, userId) {
    const owner = await users.findByEmail(email);
    if (owner && owner.id !== userId) throw HttpError.conflict(EMAIL_TAKEN_MESSAGE);
  }

  return {
    /** @param {{ name?: string, email?: string, avatar?: string | null, currentPassword?: string }} changes */
    async updateProfile(user, { name, email, avatar, currentPassword }) {
      const isEmailChange = email !== undefined && email !== user.email;
      if (isEmailChange) {
        await requirePassword(user, currentPassword);
        await ensureEmailAvailable(email, user.id);
      }

      try {
        const updated = await users.updateProfile(user.id, {
          name,
          avatar,
          email: isEmailChange ? email : undefined,
        });
        return toPublicUser(updated);
      } catch (error) {
        if (isUniqueViolation(error)) throw HttpError.conflict(EMAIL_TAKEN_MESSAGE);
        throw error;
      }
    },

    /**
     * Changes the password and signs out every other session.
     * @returns {Promise<{ token: string, user: object }>} a fresh session for this device
     */
    async changePassword(user, { currentPassword, newPassword }) {
      await requirePassword(user, currentPassword);
      const updated = await users.updatePassword(user.id, await passwords.hash(newPassword));
      return { token: tokens.sign(updated), user: toPublicUser(updated) };
    },

    /** Permanently deletes the account; history is removed by the database cascade. */
    async deleteAccount(user, { currentPassword }) {
      await requirePassword(user, currentPassword);
      await users.remove(user.id);
    },
  };
}
