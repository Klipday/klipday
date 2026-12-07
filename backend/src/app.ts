import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { adminRouter } from './features/admin/admin.routes.js';
import { cronRouter } from './features/cron/cron.routes.js';
import { authRouter } from './features/authentication/auth.routes.js';
import { campaignRouter } from './features/campaign/campaign.routes.js';
import { healthRouter } from './features/health/health.routes.js';
import { socialAccountRouter } from './features/social-account/social-account.routes.js';
import { brandRouter } from './features/brand/brand.routes.js';
import { creatorRouter } from './features/creator/creator.routes.js';
import { campaignSubmissionRouter, submissionRouter } from './features/submission/submission.routes.js';
import { creatorWalletRouter } from './features/wallet/creator-wallet.routes.js';
import { walletRouter } from './features/wallet/wallet.routes.js';
import { notificationRouter } from './features/notification/notification.routes.js';
import { PRIVATE_FILE_ROUTE_PREFIX, PUBLIC_FILE_ROUTE_PREFIX } from './features/storage/storage.constants.js';
import { privateFileRouter, publicFileRouter } from './features/storage/storage.routes.js';
import { ErrorHandler } from './middleware/error.middleware.js';
import { VerifyCsrfOrigin } from './middleware/csrf.middleware.js';
import { SendSuccess } from './utils/api-response.js';

type HelmetMiddlewareFactory = (
  options?: Readonly<Record<string, unknown>>
) => express.RequestHandler;

/**
 * Builds the Express application with security middleware (Helmet, CORS),
 * JSON parsing, routes, and the centralized error handler.
 *
 * @returns A configured Express application (not yet listening).
 */
export function CreateApp() {
  const app = express();

  // Trust the single Railway edge proxy hop so req.secure, req.protocol, and client IPs are resolved correctly
  app.set('trust proxy', 1);

  const configuredOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const parsedOrigins = configuredOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedOrigins = parsedOrigins.length > 0 ? parsedOrigins : ['http://localhost:5173'];

  const helmetFn = (
    typeof helmet === 'function'
      ? helmet
      : (helmet as unknown as { default: HelmetMiddlewareFactory }).default
  ) as HelmetMiddlewareFactory;
  app.use(helmetFn());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );

  app.use(express.json());
  app.use(cookieParser());
  app.use(VerifyCsrfOrigin);

  app.get('/', (_req, res) => {
    SendSuccess(res, { service: 'klipday-api', status: 'ok' }, 'Klipday API is running');
  });

  app.use('/health', healthRouter);

  app.use('/auth', authRouter);
  app.use('/admin/cron', cronRouter);
  app.use('/admin', adminRouter);
  app.use('/social-accounts', socialAccountRouter);

  app.use('/brand', brandRouter);
  app.use('/creator', creatorRouter);
  app.use('/campaigns', campaignSubmissionRouter);
  app.use('/campaigns', campaignRouter);
  app.use('/submissions', submissionRouter);
  app.use('/wallet/creator', creatorWalletRouter);
  app.use('/wallet', walletRouter);
  app.use('/notifications', notificationRouter);
  app.use(PRIVATE_FILE_ROUTE_PREFIX, privateFileRouter);
  app.use(PUBLIC_FILE_ROUTE_PREFIX, publicFileRouter);

  app.use(ErrorHandler);

  return app;
}
