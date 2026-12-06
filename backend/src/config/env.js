import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65_535).default(4000),
  DATABASE_URL: z.url('DATABASE_URL must be a valid connection string'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('2h'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash'),
  // Set to an empty value to turn the fallback off.
  GEMINI_FALLBACK_MODEL: z.string().default('gemini-3.1-flash-lite'),
  SAFE_BROWSING_API_KEY: z.string().optional(),
});

/**
 * Validates environment variables once at startup so the server fails fast
 * with a clear message instead of failing later on the first request.
 *
 * @param {Record<string, string | undefined>} source - usually `process.env`
 * @returns {Readonly<{
 *   env: string, port: number, databaseUrl: string, jwtSecret: string,
 *   jwtExpiresIn: string, corsOrigins: string[], geminiApiKey: string,
 *   geminiModel: string, geminiFallbackModel: string | undefined,
 *   safeBrowsingApiKey: string | undefined
 * }>}
 */
export function loadConfig(source) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration. ${problems}`);
  }

  const env = parsed.data;
  return Object.freeze({
    env: env.NODE_ENV,
    port: env.PORT,
    databaseUrl: env.DATABASE_URL,
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
    corsOrigins: env.CORS_ORIGIN.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    geminiApiKey: env.GEMINI_API_KEY,
    geminiModel: env.GEMINI_MODEL,
    geminiFallbackModel: env.GEMINI_FALLBACK_MODEL.trim() || undefined,
    safeBrowsingApiKey: env.SAFE_BROWSING_API_KEY || undefined,
  });
}
