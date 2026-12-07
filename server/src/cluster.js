// Runs one API worker per CPU core (or WEB_CONCURRENCY) behind Node's built-in
// load balancer, and replaces any worker that dies. Use it on a single big
// machine; across several machines, run `npm start` on each behind a load
// balancer instead. Set REDIS_URL either way so rate limits are shared.
import cluster from 'node:cluster';
import os from 'node:os';
import env from './config/env.js';
import logger from './lib/logger.js';

const workers = env.WEB_CONCURRENCY || os.availableParallelism();

if (cluster.isPrimary) {
  logger.info(`Starting ${workers} API workers`);
  if (!env.REDIS_URL && workers > 1) {
    logger.warn('REDIS_URL is not set: each worker keeps its own rate-limit counters');
  }
  for (let i = 0; i < workers; i += 1) cluster.fork();

  let stopping = false;
  cluster.on('exit', (worker, code, signal) => {
    if (stopping) return;
    logger.error(`Worker ${worker.process.pid} exited (${signal || code}), starting a new one`);
    setTimeout(() => cluster.fork(), 1_000).unref();
  });

  const stop = (signal) => {
    stopping = true;
    logger.info(`${signal} received, stopping workers`);
    for (const w of Object.values(cluster.workers)) w?.process.kill(signal);
  };
  process.on('SIGTERM', () => stop('SIGTERM'));
  process.on('SIGINT', () => stop('SIGINT'));
} else {
  await import('./server.js');
}
