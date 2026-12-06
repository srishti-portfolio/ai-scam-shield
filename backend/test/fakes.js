import { randomUUID } from 'node:crypto';
import { vi } from 'vitest';
import { TITLE_SYSTEM_INSTRUCTION } from '../src/analysis/prompts.js';
import { createApp } from '../src/app.js';
import { createAssistantService } from '../src/services/assistantService.js';
import { createAuthService } from '../src/services/authService.js';
import { createConversationService } from '../src/services/conversationService.js';
import { createProfileService } from '../src/services/profileService.js';
import { createScamAnalyzer } from '../src/services/scamAnalyzer.js';
import { createPasswordHasher } from '../src/utils/passwords.js';
import { createTokenService } from '../src/utils/tokens.js';
import { createTtlCache } from '../src/utils/ttlCache.js';

export const STRONG_PASSWORD = 'Sh1eld!pass';

export const testConfig = Object.freeze({
  env: 'test',
  port: 0,
  databaseUrl: 'postgresql://localhost/test',
  jwtSecret: 'test-secret-that-is-at-least-32-characters-long',
  jwtExpiresIn: '1h',
  corsOrigins: ['http://localhost:5173'],
  geminiApiKey: 'test-key',
  geminiModel: 'test-model',
  geminiFallbackModel: 'test-fallback-model',
  safeBrowsingApiKey: undefined,
});

export const silentLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

/** In-memory stand-in for the user repository. */
export function createFakeUsers() {
  const rows = new Map();
  return {
    rows,
    async findByEmail(email) {
      return [...rows.values()].find((user) => user.email === email) ?? null;
    },
    async findById(id) {
      return rows.get(id) ?? null;
    },
    async create({ name, email, passwordHash }) {
      const user = {
        id: randomUUID(),
        name,
        email,
        passwordHash,
        avatar: null,
        tokenVersion: 0,
        privacyAcceptedAt: new Date(),
        createdAt: new Date(),
      };
      rows.set(user.id, user);
      return user;
    },
    async updateProfile(id, changes) {
      const user = rows.get(id);
      for (const field of ['name', 'email', 'avatar']) {
        if (changes[field] !== undefined) user[field] = changes[field];
      }
      return user;
    },
    async updatePassword(id, passwordHash) {
      const user = rows.get(id);
      user.passwordHash = passwordHash;
      user.tokenVersion += 1;
      return user;
    },
    async remove(id) {
      rows.delete(id);
    },
  };
}

/** In-memory stand-in for the history repository. */
export function createFakeHistory() {
  const entries = [];
  return {
    entries,
    async add({ userId, kind, input, result }) {
      const entry = { id: randomUUID(), userId, kind, input, result, createdAt: new Date() };
      entries.unshift(entry);
      const { userId: _owner, ...publicEntry } = entry;
      return publicEntry;
    },
    async list({ userId, kind, limit, offset }) {
      const mine = entries.filter(
        (entry) => entry.userId === userId && (!kind || entry.kind === kind),
      );
      const page = mine.slice(offset, offset + limit).map(({ userId: _owner, ...entry }) => entry);
      return { items: page, hasMore: mine.length > offset + limit };
    },
    async recentTips(userId, limit) {
      return entries
        .filter((entry) => entry.userId === userId && entry.result.empower?.tip)
        .slice(0, limit)
        .map((entry) => entry.result.empower.tip);
    },
    async remove(userId, id) {
      const index = entries.findIndex((entry) => entry.id === id && entry.userId === userId);
      if (index === -1) return false;
      entries.splice(index, 1);
      return true;
    },
    async clear(userId) {
      for (let index = entries.length - 1; index >= 0; index -= 1) {
        if (entries[index].userId === userId) entries.splice(index, 1);
      }
    },
  };
}

/** In-memory stand-in for the conversation repository. */
export function createFakeConversations() {
  const conversations = [];
  const storedMessages = [];
  let nextMessageId = 1;
  const strip = ({ userId: _owner, ...conversation }) => conversation;
  const owned = (userId, id) =>
    conversations.find((conversation) => conversation.id === id && conversation.userId === userId);

  return {
    conversations,
    storedMessages,
    async create({ userId, title }) {
      const now = new Date();
      const conversation = { id: randomUUID(), userId, title, createdAt: now, updatedAt: now };
      conversations.unshift(conversation);
      return strip(conversation);
    },
    async list(userId) {
      return conversations
        .filter((conversation) => conversation.userId === userId)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map(strip);
    },
    async find(userId, id) {
      const conversation = owned(userId, id);
      return conversation ? strip(conversation) : null;
    },
    async messages({ userId, conversationId, limit }) {
      if (!owned(userId, conversationId)) return [];
      return storedMessages
        .filter((message) => message.conversationId === conversationId)
        .slice(-limit)
        .map(({ conversationId: _parent, ...message }) => message);
    },
    async addExchange({ userId, conversationId, question, answer }) {
      const conversation = owned(userId, conversationId);
      if (!conversation) return [];
      conversation.updatedAt = new Date(Date.now() + nextMessageId);
      const saved = [
        ['user', question],
        ['model', answer],
      ].map(([role, text]) => {
        const message = { id: String(nextMessageId), role, text, createdAt: new Date() };
        nextMessageId += 1;
        storedMessages.push({ ...message, conversationId });
        return message;
      });
      return saved;
    },
    async remove(userId, id) {
      const conversation = owned(userId, id);
      if (!conversation) return false;
      conversations.splice(conversations.indexOf(conversation), 1);
      return true;
    },
  };
}

export const SAMPLE_AI_ANALYSIS = Object.freeze({
  riskScore: 90,
  threatType: 'phishing',
  summary: 'This is a bank phishing message.',
  redFlags: [
    { title: 'Fake bank link', evidence: 'sbi-kyc.xyz', explanation: 'Not the real bank.' },
  ],
  prevention: ['Do not click the link.'],
  empowerTip: 'Banks never ask for OTPs.',
});

export const SAMPLE_ANSWER = 'Use strong, unique passwords.';
export const SAMPLE_TITLE = 'Strong password tips';

/** Answers chat questions with `text`, and conversation-title requests with `title`. */
export function createFakeGemini({
  json = SAMPLE_AI_ANALYSIS,
  text = SAMPLE_ANSWER,
  title = SAMPLE_TITLE,
} = {}) {
  return {
    generateJson: vi.fn().mockResolvedValue(json),
    generateText: vi.fn(async ({ systemInstruction }) =>
      systemInstruction === TITLE_SYSTEM_INSTRUCTION ? title : text,
    ),
  };
}

export function createFakeSafeBrowsing(result = { status: 'clean', matches: [] }) {
  return { check: vi.fn().mockResolvedValue(result) };
}

/**
 * A fully wired app backed by in-memory fakes, for HTTP-level tests.
 */
export function buildTestApp({
  gemini = createFakeGemini(),
  safeBrowsing = createFakeSafeBrowsing(),
} = {}) {
  const users = createFakeUsers();
  const history = createFakeHistory();
  const conversations = createFakeConversations();
  const passwords = createPasswordHasher({ cost: 4 });
  const tokens = createTokenService({
    secret: testConfig.jwtSecret,
    expiresIn: testConfig.jwtExpiresIn,
  });

  const services = {
    users,
    history,
    tokens,
    authService: createAuthService({ users, passwords, tokens }),
    profileService: createProfileService({ users, passwords, tokens }),
    analyzer: createScamAnalyzer({
      gemini,
      safeBrowsing,
      cache: createTtlCache(),
      logger: silentLogger,
    }),
    conversationService: createConversationService({
      assistant: createAssistantService({ gemini, logger: silentLogger }),
      conversations,
      history,
    }),
  };

  const app = createApp({ config: testConfig, services, logger: silentLogger });
  return { app, users, history, conversations, tokens, gemini, safeBrowsing, passwords };
}

/** Signs up a user through the API and returns their token. */
export async function signUp(agent, overrides = {}) {
  const response = await agent.post('/api/auth/signup').send({
    name: 'Asha Rao',
    email: 'asha@example.com',
    password: STRONG_PASSWORD,
    acceptPrivacy: true,
    ...overrides,
  });
  return { token: response.body.token, user: response.body.user, response };
}
