import crypto from 'node:crypto';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redis } from '../lib/redis.js';
import ApiError from '../lib/ApiError.js';
import logger from '../lib/logger.js';
import env from '../config/env.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// CSRF, in layers:
//  1. Cookies are SameSite=Strict (configurable), so most cross-site requests
//     arrive without them at all.
//  2. State-changing requests must carry X-Requested-With. Browsers won't add
//     a custom header cross-origin without a CORS preflight, and CORS only
//     answers preflights from the allow-list.
//  3. If an Origin header is present on such a request it must be allowed.
export function csrfGuard(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.get('X-Requested-With') !== 'XMLHttpRequest') {
    return next(ApiError.forbidden('Missing request header', 'csrf'));
  }
  const origin = req.get('Origin');
  if (origin && !env.clientOrigins.includes(origin)) {
    return next(ApiError.forbidden('Request origin not allowed', 'csrf'));
  }
  next();
}

// API responses carry personal data: keep them out of browser and proxy
// caches unless a route opts in (like /meta), and turn off powerful browser
// features nothing here needs.
export function apiHeaders(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  next();
}

// State-changing requests with a body must be JSON or a multipart upload.
// Stops form-encoded or text/plain bodies (the classic CSRF shapes) early.
export function requireBodyType(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const length = Number(req.get('Content-Length') || 0);
  const chunked = Boolean(req.get('Transfer-Encoding'));
  if (!length && !chunked) return next();
  if (req.is(['application/json', 'multipart/form-data'])) return next();
  return next(new ApiError(415, 'Send JSON or multipart/form-data', { code: 'unsupported_media_type' }));
}

// Request id + one structured log line per request, after it finishes.
export function requestContext(req, res, next) {
  const incoming = req.get('X-Request-Id');
  req.id = incoming && /^[\w-]{8,64}$/.test(incoming) ? incoming : crypto.randomUUID();
  res.set('X-Request-Id', req.id);
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    if (req.originalUrl === '/api/health' && res.statusCode === 200) return;
    logger[level](`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${ms.toFixed(0)}ms`, {
      reqId: req.id,
      user: req.user?.id,
    });
  });
  next();
}

const handler = (_req, _res, next, options) => next(ApiError.tooMany(options.message));

// With Redis every API process shares the same counters; otherwise each
// process counts on its own (fine for one instance).
let storeCount = 0;
const store = () =>
  redis
    ? new RedisStore({ sendCommand: (...args) => redis.sendCommand(args), prefix: `trelvo:rl:${storeCount++}:` })
    : undefined;

const limiter = (windowMs, limit, message, extra = {}) =>
  rateLimit({
    store: store(),
    // Fail open if Redis is briefly unreachable rather than locking everyone out.
    passOnStoreError: true,
    windowMs,
    limit: env.isTest ? 10_000 : limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message,
    handler,
    ...extra,
  });

const MIN = 60 * 1000;

export const apiLimiter = limiter(15 * MIN, 600, 'Too many requests from this network. Try again in a few minutes.');

export const authLimiter = limiter(15 * MIN, 20, 'Too many attempts. Wait 15 minutes and try again.', {
  skipSuccessfulRequests: true,
});

// Password reset and verification emails: strict, counted per IP.
export const emailLimiter = limiter(60 * MIN, 5, 'Too many email requests. Try again in an hour.');

export const contactLimiter = limiter(60 * MIN, 5, 'Thanks, we have your messages. Try again later if you need to.');

// Second layer for email-sending endpoints, counted per target address /
// account so a victim's inbox can't be flooded from many IPs. Mounted after
// validation so the address is already normalised.
export const emailTargetLimiter = limiter(
  60 * MIN,
  3,
  'Too many emails requested for this account. Try again in an hour.',
  {
    keyGenerator: (req) =>
      req.user?.id
        ? `u:${req.user.id}`
        : req.body?.email
          ? `e:${String(req.body.email).toLowerCase()}`
          : `ip:${ipKeyGenerator(req.ip)}`,
  },
);

export const uploadLimiter = limiter(60 * MIN, 60, 'Upload limit reached for now. Try again later.');

// Exposed for tests that need real limits.
export const createLimiter = limiter;
