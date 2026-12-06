import { LIMITS } from '../constants.js';
import { HttpError } from '../utils/httpError.js';

const NOT_FOUND_MESSAGE = 'Conversation not found.';

/**
 * Saved conversations with the AI assistant. The server builds the chat
 * context from stored messages, so a client cannot invent earlier turns.
 *
 * @param {{
 *   assistant: ReturnType<import('./assistantService.js').createAssistantService>,
 *   conversations: ReturnType<import('../repositories/conversationRepository.js').createConversationRepository>,
 *   history: ReturnType<import('../repositories/historyRepository.js').createHistoryRepository>
 * }} deps
 */
export function createConversationService({ assistant, conversations, history }) {
  async function findOwned(userId, conversationId) {
    const conversation = await conversations.find(userId, conversationId);
    if (!conversation) throw HttpError.notFound(NOT_FOUND_MESSAGE);
    return conversation;
  }

  return {
    /** @param {string} userId */
    list(userId) {
      return conversations.list(userId);
    },

    /** A conversation with its messages, oldest first. */
    async open(userId, conversationId) {
      const conversation = await findOwned(userId, conversationId);
      const messages = await conversations.messages({
        userId,
        conversationId,
        limit: LIMITS.conversationMessagesMax,
      });
      return { conversation, messages };
    },

    /**
     * Answers a question, inside an existing conversation or a new one named
     * by the AI. Nothing is saved when the assistant cannot answer.
     *
     * @param {{ userId: string, message: string, conversationId?: string }} input
     */
    async send({ userId, message, conversationId }) {
      const existing = conversationId ? await findOwned(userId, conversationId) : null;
      const earlierTurns = existing
        ? await conversations.messages({
            userId,
            conversationId,
            limit: LIMITS.chatHistoryMaxTurns,
          })
        : [];

      const [answer, title] = await Promise.all([
        assistant.reply({ message, history: earlierTurns }),
        existing ? null : assistant.suggestTitle(message),
      ]);

      const conversation = existing ?? (await conversations.create({ userId, title }));
      const messages = await conversations.addExchange({
        userId,
        conversationId: conversation.id,
        question: message,
        answer,
      });
      await history.add({
        userId,
        kind: 'assistant',
        input: message,
        result: { answer, conversationId: conversation.id },
      });

      const updatedAt = messages.at(-1)?.createdAt ?? conversation.updatedAt;
      return { conversation: { ...conversation, updatedAt }, messages };
    },

    /** @returns {Promise<void>} */
    async remove(userId, conversationId) {
      const removed = await conversations.remove(userId, conversationId);
      if (!removed) throw HttpError.notFound(NOT_FOUND_MESSAGE);
    },
  };
}
