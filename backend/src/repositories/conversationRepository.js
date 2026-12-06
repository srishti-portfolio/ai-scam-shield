import { LIMITS } from '../constants.js';
import { truncate } from '../utils/plainText.js';

const CONVERSATION_COLUMNS = 'id, title, created_at, updated_at';

function toConversation(row) {
  return { id: row.id, title: row.title, createdAt: row.created_at, updatedAt: row.updated_at };
}

function toMessage(row) {
  return { id: String(row.id), role: row.role, text: row.text, createdAt: row.created_at };
}

/**
 * Data access for saved AI assistant conversations. Every query checks the
 * owner, so one user can never read, extend or delete another user's chats.
 *
 * @param {{ query: (text: string, params?: unknown[]) => Promise<object[]> }} db
 */
export function createConversationRepository(db) {
  return {
    /** @param {{ userId: string, title: string }} conversation */
    async create({ userId, title }) {
      const rows = await db.query(
        `INSERT INTO conversations (user_id, title) VALUES ($1, $2)
         RETURNING ${CONVERSATION_COLUMNS}`,
        [userId, truncate(title, LIMITS.conversationTitleMaxLength)],
      );
      return toConversation(rows[0]);
    },

    /** Most recently active first. */
    async list(userId) {
      const rows = await db.query(
        `SELECT ${CONVERSATION_COLUMNS} FROM conversations
         WHERE user_id = $1
         ORDER BY updated_at DESC
         LIMIT $2`,
        [userId, LIMITS.conversationListMaxSize],
      );
      return rows.map(toConversation);
    },

    /** @returns {Promise<ReturnType<typeof toConversation> | null>} */
    async find(userId, id) {
      const rows = await db.query(
        `SELECT ${CONVERSATION_COLUMNS} FROM conversations WHERE id = $1 AND user_id = $2`,
        [id, userId],
      );
      return rows.length > 0 ? toConversation(rows[0]) : null;
    },

    /**
     * The latest messages of a conversation, oldest first.
     * @param {{ userId: string, conversationId: string, limit: number }} query
     */
    async messages({ userId, conversationId, limit }) {
      const rows = await db.query(
        `SELECT * FROM (
           SELECT m.id, m.role, m.text, m.created_at
           FROM conversation_messages m
           JOIN conversations c ON c.id = m.conversation_id
           WHERE m.conversation_id = $1 AND c.user_id = $2
           ORDER BY m.id DESC
           LIMIT $3
         ) latest ORDER BY id`,
        [conversationId, userId, limit],
      );
      return rows.map(toMessage);
    },

    /**
     * Saves a question and its answer in order, and marks the conversation
     * as active, in one statement.
     *
     * @param {{ userId: string, conversationId: string, question: string, answer: string }} exchange
     * @returns {Promise<Array<ReturnType<typeof toMessage>>>} empty when the conversation is not the user's
     */
    async addExchange({ userId, conversationId, question, answer }) {
      const rows = await db.query(
        `WITH touched AS (
           UPDATE conversations SET updated_at = now()
           WHERE id = $1 AND user_id = $2
           RETURNING id
         )
         INSERT INTO conversation_messages (conversation_id, role, text)
         SELECT touched.id, turn.role, turn.text
         FROM touched, (VALUES (1, 'user', $3::text), (2, 'model', $4::text)) AS turn (position, role, text)
         ORDER BY turn.position
         RETURNING id, role, text, created_at`,
        [conversationId, userId, question, answer],
      );
      return rows.map(toMessage);
    },

    /** @returns {Promise<boolean>} false when the conversation does not exist or is not the user's */
    async remove(userId, id) {
      const rows = await db.query(
        'DELETE FROM conversations WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId],
      );
      return rows.length > 0;
    },
  };
}
