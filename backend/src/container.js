import { createConversationRepository } from './repositories/conversationRepository.js';
import { createHistoryRepository } from './repositories/historyRepository.js';
import { createUserRepository } from './repositories/userRepository.js';
import { createAssistantService } from './services/assistantService.js';
import { createAuthService } from './services/authService.js';
import { createConversationService } from './services/conversationService.js';
import { createGeminiClient } from './services/geminiClient.js';
import { createProfileService } from './services/profileService.js';
import { createSafeBrowsingClient } from './services/safeBrowsingClient.js';
import { createScamAnalyzer } from './services/scamAnalyzer.js';
import { createPasswordHasher } from './utils/passwords.js';
import { createTokenService } from './utils/tokens.js';
import { createTtlCache } from './utils/ttlCache.js';

/**
 * Wires every service together in one place (the composition root).
 * Pass `overrides` to swap a dependency, e.g. a fake Gemini client in tests.
 *
 * @param {{ config: ReturnType<import('./config/env.js').loadConfig>, db: { query: Function }, overrides?: object }} options
 */
export function buildServices({ config, db, overrides = {} }) {
  const users = createUserRepository(db);
  const history = createHistoryRepository(db);
  const conversations = createConversationRepository(db);
  const passwords = overrides.passwords ?? createPasswordHasher();
  const tokens = createTokenService({ secret: config.jwtSecret, expiresIn: config.jwtExpiresIn });
  const gemini =
    overrides.gemini ??
    createGeminiClient({
      apiKey: config.geminiApiKey,
      model: config.geminiModel,
      fallbackModel: config.geminiFallbackModel,
    });
  const safeBrowsing =
    overrides.safeBrowsing ?? createSafeBrowsingClient({ apiKey: config.safeBrowsingApiKey });

  const assistant = createAssistantService({ gemini });

  return {
    users,
    history,
    tokens,
    authService: createAuthService({ users, passwords, tokens }),
    profileService: createProfileService({ users, passwords, tokens }),
    analyzer: createScamAnalyzer({ gemini, safeBrowsing, cache: createTtlCache() }),
    conversationService: createConversationService({ assistant, conversations, history }),
  };
}
