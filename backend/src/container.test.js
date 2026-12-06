import { describe, expect, it, vi } from 'vitest';
import { createFakeGemini, createFakeSafeBrowsing, testConfig } from '../test/fakes.js';
import { buildServices } from './container.js';

describe('buildServices', () => {
  const db = { query: vi.fn().mockResolvedValue([]) };

  it('wires every service the app needs', () => {
    const services = buildServices({ config: testConfig, db });
    expect(Object.keys(services).sort()).toEqual(
      [
        'analyzer',
        'authService',
        'conversationService',
        'history',
        'profileService',
        'tokens',
        'users',
      ].sort(),
    );
  });

  it('uses injected overrides', async () => {
    const gemini = createFakeGemini();
    const safeBrowsing = createFakeSafeBrowsing();
    const services = buildServices({ config: testConfig, db, overrides: { gemini, safeBrowsing } });

    await services.analyzer.analyze({ kind: 'link', content: 'example.com' });
    expect(gemini.generateJson).toHaveBeenCalled();
    expect(safeBrowsing.check).toHaveBeenCalled();
  });

  it('signs tokens with the configured secret', () => {
    const { tokens } = buildServices({ config: testConfig, db });
    const token = tokens.sign({ id: 'u1', tokenVersion: 0 });
    expect(tokens.verify(token)).toEqual({ userId: 'u1', tokenVersion: 0 });
  });
});
