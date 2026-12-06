import { LIMITS } from '../constants.js';
import { truncate } from '../utils/plainText.js';

const ENTRY_COLUMNS = 'id, kind, input, result, created_at';

function toEntry(row) {
  return {
    id: row.id,
    kind: row.kind,
    input: row.input,
    result: row.result,
    createdAt: row.created_at,
  };
}

/**
 * Data access for a user's activity history. Every query is scoped by
 * user_id, so one user can never read or delete another user's entries.
 *
 * @param {{ query: (text: string, params?: unknown[]) => Promise<object[]> }} db
 */
export function createHistoryRepository(db) {
  return {
    /** @param {{ userId: string, kind: string, input: string, result: object }} entry */
    async add({ userId, kind, input, result }) {
      const rows = await db.query(
        `INSERT INTO history (user_id, kind, input, result)
         VALUES ($1, $2, $3, $4)
         RETURNING ${ENTRY_COLUMNS}`,
        [userId, kind, truncate(input, LIMITS.storedInputMaxLength), JSON.stringify(result)],
      );
      return toEntry(rows[0]);
    },

    /**
     * Newest first. Fetches one extra row to know whether more pages exist.
     * @param {{ userId: string, kind?: string, limit: number, offset: number }} query
     */
    async list({ userId, kind, limit, offset }) {
      const rows = await db.query(
        `SELECT ${ENTRY_COLUMNS} FROM history
         WHERE user_id = $1 AND ($2::text IS NULL OR kind = $2)
         ORDER BY created_at DESC
         LIMIT $3 OFFSET $4`,
        [userId, kind ?? null, limit + 1, offset],
      );
      return { items: rows.slice(0, limit).map(toEntry), hasMore: rows.length > limit };
    },

    /**
     * Empower tips from the user's latest checks, newest first.
     * @param {string} userId
     * @param {number} limit
     * @returns {Promise<string[]>}
     */
    async recentTips(userId, limit) {
      const rows = await db.query(
        `SELECT result->'empower'->>'tip' AS tip FROM history
         WHERE user_id = $1 AND result->'empower'->>'tip' IS NOT NULL
         ORDER BY created_at DESC
         LIMIT $2`,
        [userId, limit],
      );
      return rows.map((row) => row.tip);
    },

    /** @returns {Promise<boolean>} false when the entry does not exist or is not the user's */
    async remove(userId, id) {
      const rows = await db.query(
        'DELETE FROM history WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId],
      );
      return rows.length > 0;
    },

    async clear(userId) {
      await db.query('DELETE FROM history WHERE user_id = $1', [userId]);
    },
  };
}
