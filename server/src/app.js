import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import hpp from 'hpp';
import mongoSanitize from 'express-mongo-sanitize';
import yaml from 'js-yaml';
import swaggerUi from 'swagger-ui-express';

import env from './config/env.js';
import routes from './routes/index.js';
import { csrfGuard, apiLimiter, requestContext, apiHeaders, requireBodyType } from './middleware/security.js';
import { notFound, errorHandler } from './middleware/error.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestContext);
  if (env.TRUST_PROXY) app.set('trust proxy', env.TRUST_PROXY);

  // Swagger UI needs inline scripts/styles, so it gets mounted before the
  // strict CSP and only when explicitly enabled.
  if (env.ENABLE_API_DOCS) {
    const spec = yaml.load(fs.readFileSync(path.join(__dirname, 'docs', 'openapi.yaml'), 'utf8'));
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'Trelvo API' }));
    app.get('/api/docs.json', (_req, res) => res.json(spec));
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
      crossOriginResourcePolicy: { policy: 'same-site' },
      // HSTS only makes sense once TLS is in front of us.
      strictTransportSecurity: env.isProd ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false,
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  app.use(
    cors({
      origin(origin, cb) {
        // No Origin header = same-origin request, curl, health checks, etc.
        if (!origin || env.clientOrigins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-Requested-With', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }),
  );

  app.use(compression());

  app.use(express.json({ limit: '50kb' }));
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));
  app.use(cookieParser());
  app.use(mongoSanitize({ replaceWith: '_' }));
  app.use(hpp());

  app.use('/api', apiHeaders, apiLimiter, csrfGuard, requireBodyType, routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
