import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initStorage } from './services/storage.service.js';
import { createApp } from './app.js';
import { initMail, closeMail } from './services/email.service.js';
import { closeRedis } from './lib/redis.js';
import logger from './lib/logger.js';

async function start() {
  await initStorage();
  await connectDB(env.MONGO_URI);
  // Not awaited: a slow SMTP handshake should not delay startup.
  initMail();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    if (env.ENABLE_API_DOCS) logger.info(`Docs at http://localhost:${env.PORT}/api/docs`);
  });

  // Longer than common load balancer idle timeouts (60s) so the balancer,
  // not Node, closes idle connections.
  server.keepAliveTimeout = 61_000;
  server.headersTimeout = 65_000;
  server.requestTimeout = 60_000;

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully`);

    const force = setTimeout(() => {
      logger.error('Could not close connections in time, forcing exit');
      process.exit(1);
    }, 10_000);
    force.unref();

    server.close(async () => {
      closeMail();
      await closeRedis();
      await disconnectDB().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { err: reason });
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception, exiting', { err });
  process.exit(1);
});

start().catch((err) => {
  logger.error('Failed to start server', { err });
  process.exit(1);
});
