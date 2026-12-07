import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import Session from '../models/Session.js';
import { COOKIES } from '../config/constants.js';
import { randomToken, sha256, safeEqual } from '../lib/crypto.js';
import { clientIp, userAgent } from '../lib/helpers.js';
import logger from '../lib/logger.js';

const ISSUER = 'trelvo-api';
const ACCESS_MS = env.ACCESS_TOKEN_TTL_MIN * 60 * 1000;
const REFRESH_MS = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
const KEEP_PREVIOUS = 20;

/* ------------------------------ access tokens ----------------------------- */

export function signAccess(user, sessionId) {
  return jwt.sign({ sid: sessionId.toString() }, env.JWT_SECRET, {
    subject: user._id.toString(),
    expiresIn: `${env.ACCESS_TOKEN_TTL_MIN}m`,
    issuer: ISSUER,
    audience: 'access',
    algorithm: 'HS256',
  });
}

export const verifyAccess = (token) =>
  jwt.verify(token, env.JWT_SECRET, { issuer: ISSUER, audience: 'access', algorithms: ['HS256'] });

// Short-lived ticket between "password ok" and "2FA code ok".
export const signMfaChallenge = (user) =>
  jwt.sign({}, env.JWT_SECRET, {
    subject: user._id.toString(),
    expiresIn: '5m',
    issuer: ISSUER,
    audience: 'mfa',
    algorithm: 'HS256',
  });

export const verifyMfaChallenge = (token) =>
  jwt.verify(token, env.JWT_SECRET, { issuer: ISSUER, audience: 'mfa', algorithms: ['HS256'] });

/* --------------------------------- cookies -------------------------------- */

const base = () => ({ httpOnly: true, secure: env.COOKIE_SECURE, sameSite: env.COOKIE_SAMESITE });
// The refresh cookie only ever travels to the auth routes.
const accessOpts = () => ({ ...base(), path: '/api' });
const refreshOpts = () => ({ ...base(), path: '/api/auth' });

function setCookies(res, access, refresh) {
  res.cookie(COOKIES.ACCESS, access, { ...accessOpts(), maxAge: ACCESS_MS });
  res.cookie(COOKIES.REFRESH, refresh, { ...refreshOpts(), maxAge: REFRESH_MS });
}

export function clearCookies(res) {
  res.clearCookie(COOKIES.ACCESS, accessOpts());
  res.clearCookie(COOKIES.REFRESH, refreshOpts());
}

/* -------------------------------- sessions -------------------------------- */

// Refresh token format: "<sessionId>.<secret>". The id lets us find the row
// without scanning; the secret is what actually proves possession.
const composeRefresh = (sessionId, secret) => `${sessionId}.${secret}`;

function parseRefresh(token) {
  if (typeof token !== 'string') return null;
  const [id, secret, extra] = token.split('.');
  if (extra !== undefined || !/^[a-f0-9]{24}$/.test(id || '') || !secret) return null;
  return { id, secret };
}

export async function startSession(req, res, user) {
  const secret = randomToken();
  const session = await Session.create({
    user: user._id,
    tokenHash: sha256(secret),
    ip: clientIp(req),
    userAgent: userAgent(req),
    expiresAt: new Date(Date.now() + REFRESH_MS),
  });
  setCookies(res, signAccess(user, session._id), composeRefresh(session._id, secret));
  return session;
}

export class RefreshError extends Error {}

// Returns { session, userId } on success. Throws RefreshError otherwise.
export async function rotateSession(req, res) {
  const parsed = parseRefresh(req.cookies?.[COOKIES.REFRESH]);
  if (!parsed) throw new RefreshError('missing');

  const session = await Session.findById(parsed.id);
  if (!session || !session.isActive()) throw new RefreshError('inactive');

  const presented = sha256(parsed.secret);

  if (!safeEqual(presented, session.tokenHash)) {
    if (session.previousHashes.includes(presented)) {
      // An old token came back. Either the user's cookie jar is confused or
      // someone else has a copy. We can't tell which, so end the session.
      session.revokedAt = new Date();
      session.revokedReason = 'refresh_reuse';
      await session.save();
      logger.warn('Refresh token reuse detected, session revoked', {
        session: session.id,
        user: session.user.toString(),
      });
    }
    throw new RefreshError('mismatch');
  }

  const secret = randomToken();
  session.previousHashes = [session.tokenHash, ...session.previousHashes].slice(0, KEEP_PREVIOUS);
  session.tokenHash = sha256(secret);
  session.lastUsedAt = new Date();
  session.ip = clientIp(req);
  session.userAgent = userAgent(req);
  await session.save();

  setCookies(res, signAccess({ _id: session.user }, session._id), composeRefresh(session._id, secret));
  return session;
}

export async function revokeSession(id, reason = 'logout') {
  await Session.updateOne({ _id: id, revokedAt: null }, { revokedAt: new Date(), revokedReason: reason });
}

export async function revokeAllSessions(userId, { except, reason = 'logout_all' } = {}) {
  const filter = { user: userId, revokedAt: null };
  if (except) filter._id = { $ne: except };
  const { modifiedCount } = await Session.updateMany(filter, { revokedAt: new Date(), revokedReason: reason });
  return modifiedCount;
}

export function sessionIdFromRefreshCookie(req) {
  return parseRefresh(req.cookies?.[COOKIES.REFRESH])?.id ?? null;
}
