import {
  ASSISTANT_SYSTEM_INSTRUCTION,
  buildTitlePrompt,
  TITLE_SYSTEM_INSTRUCTION,
} from '../analysis/prompts.js';
import { LIMITS } from '../constants.js';
import { HttpError } from '../utils/httpError.js';
import { toPlainText, truncate } from '../utils/plainText.js';

const FALLBACK_TITLE_WORDS = 6;

/**
 * Converts the chat transcript to Gemini's format. Gemini expects the
 * conversation to start with a user turn, so leading model turns are dropped.
 *
 * @param {Array<{ role: 'user' | 'model', text: string }>} history
 * @param {string} message
 */
export function toGeminiContents(history, message) {
  const firstUserTurn = history.findIndex((turn) => turn.role === 'user');
  const relevant = firstUserTurn === -1 ? [] : history.slice(firstUserTurn);
  return [...relevant, { role: 'user', text: message }].map(({ role, text }) => ({
    role,
    parts: [{ text }],
  }));
}

/**
 * A title made from the first words of the question, used when the AI
 * cannot name the conversation.
 *
 * @param {string} message
 */
export function fallbackTitle(message) {
  const words = message.trim().split(/\s+/);
  const title = words.slice(0, FALLBACK_TITLE_WORDS).join(' ');
  const shortened = words.length > FALLBACK_TITLE_WORDS ? `${title}…` : title;
  return truncate(shortened, LIMITS.conversationTitleMaxLength);
}

/**
 * Tidies a model-written title: first line only, no Markdown, quotes or
 * trailing full stop.
 *
 * @param {string} raw
 * @returns {string} empty when nothing usable is left
 */
export function cleanTitle(raw) {
  const [firstLine = ''] = toPlainText(raw).split('\n');
  const title = firstLine
    .replace(/^(title\s*:\s*|-\s+)/i, '')
    .replace(/^["'“‘]+|["'”’.]+$/g, '')
    .trim();
  return truncate(title, LIMITS.conversationTitleMaxLength);
}

/**
 * The cyber-safety chat assistant.
 *
 * @param {{ gemini: ReturnType<import('./geminiClient.js').createGeminiClient>, logger?: Pick<Console, 'warn'> }} deps
 */
export function createAssistantService({ gemini, logger = console }) {
  return {
    /**
     * @param {{ message: string, history: Array<{ role: 'user' | 'model', text: string }> }} input
     * @returns {Promise<string>} plain-text answer
     */
    async reply({ message, history }) {
      try {
        const answer = await gemini.generateText({
          systemInstruction: ASSISTANT_SYSTEM_INSTRUCTION,
          contents: toGeminiContents(history, message),
        });
        return toPlainText(answer);
      } catch (error) {
        logger.warn(`Assistant unavailable: ${error.message}`);
        throw HttpError.serviceUnavailable(
          'The assistant is unavailable right now. Please try again in a moment.',
        );
      }
    },

    /**
     * Names a new conversation from its first question. Never fails: falls
     * back to the question's first words.
     *
     * @param {string} message
     * @returns {Promise<string>}
     */
    async suggestTitle(message) {
      try {
        const raw = await gemini.generateText({
          systemInstruction: TITLE_SYSTEM_INSTRUCTION,
          contents: toGeminiContents([], buildTitlePrompt(message)),
        });
        return cleanTitle(raw) || fallbackTitle(message);
      } catch (error) {
        logger.warn(`Conversation title unavailable: ${error.message}`);
        return fallbackTitle(message);
      }
    },
  };
}
