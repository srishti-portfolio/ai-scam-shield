import bcrypt from 'bcryptjs';

const PRODUCTION_COST = 12;

/**
 * Wraps bcrypt so the work factor can be lowered in tests.
 *
 * @param {{ cost?: number }} [options]
 */
export function createPasswordHasher({ cost = PRODUCTION_COST } = {}) {
  let dummyHashPromise;

  return {
    hash: (password) => bcrypt.hash(password, cost),
    verify: (password, hash) => bcrypt.compare(password, hash),

    /**
     * Runs a comparison that always fails. Used when no account matches an
     * email, so the response time does not reveal which emails are registered.
     */
    async verifyAgainstDummy(password) {
      dummyHashPromise ??= bcrypt.hash('placeholder-password-for-timing', cost);
      await bcrypt.compare(password, await dummyHashPromise);
      return false;
    },
  };
}
