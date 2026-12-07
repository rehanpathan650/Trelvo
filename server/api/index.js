// Vercel serverless entry point. vercel.json sends every request here.
// One instance handles many requests, so the database connection, storage and
// the Express app are created once per instance and reused.
import { waitUntil } from '@vercel/functions';
import env from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { initStorage } from '../src/services/storage.service.js';
import { initMail } from '../src/services/email.service.js';
import { createApp } from '../src/app.js';
import { setBackgroundRunner } from '../src/lib/background.js';
import logger from '../src/lib/logger.js';

setBackgroundRunner((promise) => waitUntil(promise.catch(() => {})));

let ready = null;

async function boot() {
  await initStorage();
  await connectDB(env.MONGO_URI);
  // Not awaited, but kept alive so the SMTP check can finish after the
  // first response instead of being frozen half way.
  waitUntil(initMail().catch(() => {}));
  return createApp();
}

export default async function handler(req, res) {
  ready ??= boot().catch((err) => {
    ready = null; // try again on the next request
    throw err;
  });
  try {
    const app = await ready;
    return app(req, res);
  } catch (err) {
    logger.error('API failed to start', {
      err,
      // The driver's per-server errors say whether it was the network, TLS or auth.
      servers: [...(err.reason?.servers?.values?.() ?? [])].map((d) => `${d.address}: ${d.error?.message ?? d.type}`),
    });
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: { message: 'Service is starting up, try again in a moment' } }));
  }
}
