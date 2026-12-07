import QRCode from 'qrcode';
import User from '../models/User.js';
import Provider from '../models/Provider.js';
import Session from '../models/Session.js';
import OneTimeToken from '../models/OneTimeToken.js';
import ApiError from '../lib/ApiError.js';
import { asyncHandler } from '../lib/helpers.js';
import { encrypt, decrypt } from '../lib/crypto.js';
import { generateSecret, verifyCode, otpauthUrl } from '../lib/totp.js';
import { revokeAllSessions, revokeSession, clearCookies } from '../services/session.service.js';
import { removeFile } from '../services/storage.service.js';
import { mail } from '../services/email.service.js';
import { audit } from '../services/audit.service.js';
import { ROLES, APP_NAME } from '../config/constants.js';

async function withPassword(userId) {
  return User.findById(userId).select('+password');
}

async function assertPassword(user, password) {
  if (!(await user.comparePassword(password))) {
    throw ApiError.badRequest('Some fields need your attention', [
      { field: 'password', message: 'That password is not right' },
    ]);
  }
}

/* -------------------------------- sessions -------------------------------- */

export const listSessions = asyncHandler(async (req, res) => {
  const sessions = await Session.find({ user: req.user._id, revokedAt: null, expiresAt: { $gt: new Date() } })
    .sort({ lastUsedAt: -1 })
    .select('ip userAgent createdAt lastUsedAt')
    .lean();
  res.json({
    success: true,
    sessions: sessions.map((s) => ({
      id: s._id.toString(),
      ip: s.ip,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt,
      current: s._id.equals(req.sessionId),
    })),
  });
});

export const revokeOneSession = asyncHandler(async (req, res) => {
  // Scoped to the caller, so someone else's session id is just a 404.
  const session = await Session.findOne({ _id: req.params.id, user: req.user._id, revokedAt: null });
  if (!session) throw ApiError.notFound('Session not found');
  await revokeSession(session._id, 'revoked_by_user');
  if (session._id.equals(req.sessionId)) clearCookies(res);
  if (req.user.role === ROLES.ADMIN) audit(req, 'security.session_revoked', { summary: 'Revoked a session' });
  res.json({ success: true });
});

/* -------------------------------- password -------------------------------- */

export const changePassword = asyncHandler(async (req, res) => {
  const user = await withPassword(req.user._id);
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw ApiError.badRequest('Some fields need your attention', [
      { field: 'currentPassword', message: 'Your current password is not right' },
    ]);
  }
  user.password = req.body.newPassword;
  await user.save();

  // Keep this device signed in, sign everything else out.
  const revoked = await revokeAllSessions(user._id, { except: req.sessionId, reason: 'password_changed' });
  if (user.role === ROLES.ADMIN) audit(req, 'security.password_changed');
  mail.passwordChanged(user);
  res.json({ success: true, revoked });
});

/* ------------------------------ delete account ----------------------------- */

export const deleteAccount = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.ADMIN)
    throw ApiError.forbidden('Admin accounts are removed by another admin, not self-service');

  const user = await withPassword(req.user._id);
  await assertPassword(user, req.body.password);

  const provider = await Provider.findOne({ user: user._id });
  if (provider) {
    await Promise.all([provider.photo?.storedName, ...provider.documents.map((d) => d.storedName)].map(removeFile));
    await provider.deleteOne();
  }
  await Promise.all([Session.deleteMany({ user: user._id }), OneTimeToken.deleteMany({ user: user._id })]);
  await user.deleteOne();

  clearCookies(res);
  res.json({ success: true });
});

/* ------------------------------- two factor ------------------------------- */

const adminOnly = (req) => {
  if (req.user.role !== ROLES.ADMIN) throw ApiError.forbidden('Two-factor sign-in is available for admin accounts');
};

export const setupTwoFactor = asyncHandler(async (req, res) => {
  adminOnly(req);
  if (req.user.twoFactor?.enabled) throw ApiError.conflict('Two-factor sign-in is already on');

  const secret = generateSecret();
  await User.updateOne({ _id: req.user._id }, { 'twoFactor.pendingSecret': encrypt(secret) });

  const uri = otpauthUrl({ secret, account: req.user.email, issuer: APP_NAME });
  const qr = await QRCode.toDataURL(uri, { margin: 1, width: 220 });
  res.json({ success: true, secret, otpauthUrl: uri, qr });
});

export const enableTwoFactor = asyncHandler(async (req, res) => {
  adminOnly(req);
  const user = await User.findById(req.user._id).select('+twoFactor.pendingSecret +twoFactor.lastStep');
  if (!user.twoFactor?.pendingSecret) throw ApiError.badRequest('Start the setup again to get a fresh code');

  const secret = decrypt(user.twoFactor.pendingSecret);
  const step = verifyCode(secret, req.body.code);
  if (step === null) {
    throw ApiError.badRequest('Some fields need your attention', [
      { field: 'code', message: 'That code is not right' },
    ]);
  }

  user.twoFactor = { enabled: true, secret: encrypt(secret), pendingSecret: undefined, lastStep: step };
  await user.save({ validateBeforeSave: false });
  audit(req, 'security.2fa_enabled');
  res.json({ success: true, user });
});

export const disableTwoFactor = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password +twoFactor.secret +twoFactor.lastStep');
  if (!user.twoFactor?.enabled) throw ApiError.conflict('Two-factor sign-in is not on');
  await assertPassword(user, req.body.password);
  if (verifyCode(decrypt(user.twoFactor.secret), req.body.code, { lastStep: user.twoFactor.lastStep }) === null) {
    throw ApiError.badRequest('Some fields need your attention', [
      { field: 'code', message: 'That code is not right' },
    ]);
  }
  user.twoFactor = { enabled: false, secret: undefined, pendingSecret: undefined, lastStep: -1 };
  await user.save({ validateBeforeSave: false });
  audit(req, 'security.2fa_disabled');
  res.json({ success: true, user });
});
