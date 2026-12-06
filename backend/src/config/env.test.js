import { describe, expect, it } from 'vitest';
import { loadConfig } from './env.js';

const validEnv = {
  DATABASE_URL: 'postgresql://user:pass@host.neon.tech/db?sslmode=require',
  JWT_SECRET: 'x'.repeat(32),
  GEMINI_API_KEY: 'key',
};

describe('loadConfig', () => {
  it('applies defaults for optional values', () => {
    const config = loadConfig(validEnv);
    expect(config).toMatchObject({
      env: 'development',
      port: 4000,
      jwtExpiresIn: '2h',
      corsOrigins: ['http://localhost:5173'],
      geminiModel: 'gemini-3.5-flash',
      geminiFallbackModel: 'gemini-3.1-flash-lite',
      safeBrowsingApiKey: undefined,
    });
  });

  it('splits and trims multiple CORS origins', () => {
    const config = loadConfig({ ...validEnv, CORS_ORIGIN: 'https://a.app, https://b.app ,' });
    expect(config.corsOrigins).toEqual(['https://a.app', 'https://b.app']);
  });

  it('coerces the port to a number', () => {
    expect(loadConfig({ ...validEnv, PORT: '8080' }).port).toBe(8080);
  });

  it('reads the main and fallback Gemini models', () => {
    const config = loadConfig({
      ...validEnv,
      GEMINI_MODEL: 'gemini-main',
      GEMINI_FALLBACK_MODEL: 'gemini-light',
    });
    expect(config).toMatchObject({
      geminiModel: 'gemini-main',
      geminiFallbackModel: 'gemini-light',
    });
  });

  it('turns the fallback model off when it is left empty', () => {
    expect(
      loadConfig({ ...validEnv, GEMINI_FALLBACK_MODEL: '  ' }).geminiFallbackModel,
    ).toBeUndefined();
  });

  it('treats an empty Safe Browsing key as not configured', () => {
    expect(
      loadConfig({ ...validEnv, SAFE_BROWSING_API_KEY: '' }).safeBrowsingApiKey,
    ).toBeUndefined();
  });

  it('rejects a short JWT secret with a clear message', () => {
    expect(() => loadConfig({ ...validEnv, JWT_SECRET: 'short' })).toThrow(
      /JWT_SECRET must be at least 32/,
    );
  });

  it('lists every missing variable', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL.*JWT_SECRET.*GEMINI_API_KEY/s);
  });

  it('returns a frozen object', () => {
    expect(Object.isFrozen(loadConfig(validEnv))).toBe(true);
  });
});
