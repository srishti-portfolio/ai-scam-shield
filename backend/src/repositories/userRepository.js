const USER_COLUMNS =
  'id, name, email, password_hash, avatar, token_version, privacy_accepted_at, created_at';

/** Columns a profile update may change, mapped from their property names. */
const UPDATABLE_COLUMNS = { name: 'name', email: 'email', avatar: 'avatar' };

const PG_UNIQUE_VIOLATION = '23505';

function toUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    avatar: row.avatar,
    tokenVersion: row.token_version,
    privacyAcceptedAt: row.privacy_accepted_at,
    createdAt: row.created_at,
  };
}

/**
 * Removes secrets before a user object leaves the server.
 * @param {ReturnType<typeof toUser>} user
 */
export function toPublicUser({ passwordHash, tokenVersion, ...publicFields }) {
  return publicFields;
}

/** @param {unknown} error */
export function isUniqueViolation(error) {
  return error?.code === PG_UNIQUE_VIOLATION;
}

/**
 * Data access for users. All queries are parameterised.
 *
 * @param {{ query: (text: string, params?: unknown[]) => Promise<object[]> }} db
 */
export function createUserRepository(db) {
  const one = async (text, params) => toUser((await db.query(text, params))[0]);

  return {
    findByEmail: (email) => one(`SELECT ${USER_COLUMNS} FROM users WHERE email = $1`, [email]),

    findById: (id) => one(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]),

    create: ({ name, email, passwordHash }) =>
      one(
        `INSERT INTO users (name, email, password_hash, privacy_accepted_at)
         VALUES ($1, $2, $3, now())
         RETURNING ${USER_COLUMNS}`,
        [name, email, passwordHash],
      ),

    /** Updates only the fields that are defined. */
    async updateProfile(id, changes) {
      const entries = Object.entries(UPDATABLE_COLUMNS).filter(
        ([field]) => changes[field] !== undefined,
      );
      if (entries.length === 0) return this.findById(id);

      const assignments = entries.map(([, column], index) => `${column} = $${index + 2}`);
      return one(
        `UPDATE users SET ${assignments.join(', ')}, updated_at = now()
         WHERE id = $1 RETURNING ${USER_COLUMNS}`,
        [id, ...entries.map(([field]) => changes[field])],
      );
    },

    /** Also bumps token_version, which signs out every existing session. */
    updatePassword: (id, passwordHash) =>
      one(
        `UPDATE users SET password_hash = $2, token_version = token_version + 1, updated_at = now()
         WHERE id = $1 RETURNING ${USER_COLUMNS}`,
        [id, passwordHash],
      ),

    async remove(id) {
      await db.query('DELETE FROM users WHERE id = $1', [id]);
    },
  };
}
