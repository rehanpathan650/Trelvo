import User from '../models/User.js';
import Session from '../models/Session.js';
import ApiError from '../lib/ApiError.js';
import { asyncHandler } from '../lib/helpers.js';
import { verifyAccess } from '../services/session.service.js';
import { COOKIES } from '../config/constants.js';

// Every request re-reads the session and user rows. That costs two indexed
// lookups, and buys instant revocation and role changes that apply at once.
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIES.ACCESS];
  if (!token) throw ApiError.unauthorized('Please sign in to continue', 'auth_required');

  let payload;
  try {
    payload = verifyAccess(token);
  } catch {
    throw ApiError.unauthorized('Your session has expired', 'token_expired');
  }

  const session = await Session.findById(payload.sid).select('user revokedAt expiresAt');
  if (!session || !session.isActive() || session.user.toString() !== payload.sub) {
    throw ApiError.unauthorized('Your session has ended, please sign in again', 'session_revoked');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Your session has ended, please sign in again', 'session_revoked');

  req.user = user;
  req.sessionId = session._id;
  next();
});

export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
