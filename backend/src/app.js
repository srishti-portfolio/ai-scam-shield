import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createAuthenticate } from './middleware/authenticate.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createApiLimiter } from './middleware/rateLimiters.js';
import { createAnalysisRouter } from './routes/analysisRoutes.js';
import { createAssistantRouter } from './routes/assistantRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createConversationRouter } from './routes/conversationRoutes.js';
import { createHistoryRouter } from './routes/historyRoutes.js';
import { createProfileRouter } from './routes/profileRoutes.js';

/** Profile updates may carry a small photo; every other body stays small. */
const PROFILE_BODY_LIMIT = '400kb';
const DEFAULT_BODY_LIMIT = '64kb';

/**
 * Builds the Express app from already-constructed services, so tests can
 * pass in fakes without touching the network or the database.
 *
 * @param {{ config: ReturnType<import('./config/env.js').loadConfig>, services: ReturnType<import('./container.js').buildServices>, logger?: Pick<Console, 'error'> }} deps
 */
export function createApp({ config, services, logger = console }) {
  const app = express();
  app.disable('x-powered-by');
  // Render puts one proxy in front of the app; needed for correct client IPs.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  );
  app.use('/api/profile', express.json({ limit: PROFILE_BODY_LIMIT }));
  app.use(express.json({ limit: DEFAULT_BODY_LIMIT }));
  app.use('/api', createApiLimiter());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  const authenticate = createAuthenticate({ tokens: services.tokens, users: services.users });
  const { authService, profileService, analyzer, conversationService, history } = services;

  app.use('/api/auth', createAuthRouter({ authService, authenticate }));
  app.use('/api/profile', createProfileRouter({ profileService, authenticate }));
  app.use('/api/analyze', createAnalysisRouter({ analyzer, history, authenticate }));
  app.use('/api/assistant', createAssistantRouter({ conversationService, authenticate }));
  app.use('/api/conversations', createConversationRouter({ conversationService, authenticate }));
  app.use('/api/history', createHistoryRouter({ history, authenticate }));

  app.use(notFoundHandler);
  app.use(createErrorHandler({ logger }));
  return app;
}
