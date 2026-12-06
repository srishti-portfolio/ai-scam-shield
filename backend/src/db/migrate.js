import { HISTORY_KINDS, LIMITS } from '../constants.js';

const kindList = HISTORY_KINDS.map((kind) => `'${kind}'`).join(', ');

/** Idempotent schema setup, run on every start. Order matters (foreign keys). */
export const MIGRATIONS = Object.freeze([
  `CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(${LIMITS.nameMaxLength}) NOT NULL,
    email VARCHAR(${LIMITS.emailMaxLength}) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    avatar TEXT,
    token_version INTEGER NOT NULL DEFAULT 0,
    privacy_accepted_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(16) NOT NULL CHECK (kind IN (${kindList})),
    input TEXT NOT NULL,
    result JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS history_user_created_idx ON history (user_id, created_at DESC)',
  `CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(${LIMITS.conversationTitleMaxLength}) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS conversations_user_updated_idx ON conversations (user_id, updated_at DESC)',
  `CREATE TABLE IF NOT EXISTS conversation_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(8) NOT NULL CHECK (role IN ('user', 'model')),
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS conversation_messages_conversation_idx ON conversation_messages (conversation_id, id)',
]);

/**
 * @param {{ query: (text: string) => Promise<unknown> }} db
 */
export async function migrate(db) {
  for (const statement of MIGRATIONS) {
    await db.query(statement);
  }
}
