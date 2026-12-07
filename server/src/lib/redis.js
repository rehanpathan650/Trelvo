// Optional shared state for running more than one API process. With
// REDIS_URL unset everything stays in memory, which is right for a single
// instance and for local development.
import { createClient } from 'redis';
import env from '../config/env.js';
import logger from './logger.js';

let client = null;

if (env.REDIS_URL && !env.isTest) {
  client = createClient({
    url: env.REDIS_URL,
    socket: { reconnectStrategy: (retries) => Math.min(retries * 200, 5_000) },
  });
  client.on('error', (err) => logger.error('[redis] connection error', { reason: err.message }));
  client.on('ready', () => logger.info('[redis] connected'));
  // Commands issued before the connection is up are queued by the client.
  client.connect().catch((err) => logger.error('[redis] could not connect', { reason: err.message }));
}

export const redis = client;

export async function closeRedis() {
  if (client?.isOpen) await client.quit().catch(() => {});
}
