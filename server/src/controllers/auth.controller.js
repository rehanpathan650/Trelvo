import bcrypt from 'bcryptjs';
import User, { BCRYPT_ROUNDS } from '../models/User.js';
import Provider from '../models/Provider.js';
import ApiError from '../lib/ApiError.js';
import { asyncHandler } from '../lib/helpers.js';
import { decrypt } from '../lib/crypto.js';
import { verifyCode } from '../lib/totp.js';
import {
  startSession,
  rotateSession,
  RefreshError,
  revokeSession,
  revokeAllSessions,
  clearCookies,
  sessionIdFromRefreshCookie,
  signMfaChallenge,
  verifyMfaChallenge,
} from '../services/session.service.js';
import { issueToken, consumeToken } from '../services/oneTimeToken.service.js';
import { mail } from '../services/email.service.js';
import { audit } from '../services/audit.service.js';
import { ROLES, STATUS, ONE_TIME_TOKEN } from '../config/constants.js';

// Compared against when the email doesn't exist, so a miss takes as long as
// a hit and the endpoint can't be used to enumerate accounts.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-not-a-password', BCRYPT_ROUNDS);
const INVALID = 'Email or password is incorrect';

async function sendVerification(user) {
  const token = await issueToken(user._id, ONE_TIME_TOKEN.VERIFY_EMAIL);
  await mail.verifyEmail(user, token);
}

async function completeLogin(req, res, user) {
  await user.registerSuccessfulLogin();
  await startSession(req, res, user);
  if (user.role === ROLES.ADMIN) {
    req.user = user;
    audit(req, 'auth.login', { summary: 'Admin signed in' });
  }
  res.json({ success: true, user });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');

  // Public sign-up only ever creates providers. Admins come from the seed script.
  const user = await User.create({ name, email, password, role: ROLES.PROVIDER });
  try {
    await Provider.create({
      user: user._id,
      fullName: name,
      email,
      history: [{ status: STATUS.DRAFT, note: 'Account created', by: user._id }],
    });
  } catch (err) {
    // No replica set means no multi-document transaction, so clean up by hand.
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  await sendVerification(user);
  await user.registerSuccessfulLogin();
  await startSession(req, res, user);
  res.status(201).json({ success: true, user });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +failedLogins +lockedUntil');

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw ApiError.unauthorized(INVALID, 'invalid_credentials');
  }

  if (user.isLocked()) {
    // Still burn the same time so lockout isn't observable through timing either.
    await bcrypt.compare(password, DUMMY_HASH);
    const mins = Math.ceil((user.lockedUntil - Date.now()) / 60000);
    throw ApiError.tooMany(`Too many failed attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.`);
  }

  if (!(await user.comparePassword(password))) {
    await user.registerFailedLogin();
    throw ApiError.unauthorized(INVALID, 'invalid_credentials');
  }

  if (user.twoFactor?.enabled) {
    return res.json({ success: true, twoFactorRequired: true, challenge: signMfaChallenge(user) });
  }

  await completeLogin(req, res, user);
});

export const loginTwoFactor = asyncHandler(async (req, res) => {
  let payload;
  try {
    payload = verifyMfaChallenge(req.body.challenge);
  } catch {
    throw ApiError.unauthorized('That sign-in attempt expired. Start again.', 'mfa_expired');
  }

  const user = await User.findById(payload.sub).select(
    '+twoFactor.secret +twoFactor.lastStep +failedLogins +lockedUntil',
  );
  if (!user?.twoFactor?.enabled)
    throw ApiError.unauthorized('That sign-in attempt expired. Start again.', 'mfa_expired');
  if (user.isLocked()) throw ApiError.tooMany('Too many failed attempts. Try again later.');

  const step = verifyCode(decrypt(user.twoFactor.secret), req.body.code, { lastStep: user.twoFactor.lastStep });
  if (step === null) {
    await user.registerFailedLogin();
    throw ApiError.unauthorized('That code is not right. Codes change every 30 seconds.', 'invalid_code');
  }
  user.twoFactor.lastStep = step;
  await completeLogin(req, res, user);
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    await rotateSession(req, res);
  } catch (err) {
    if (!(err instanceof RefreshError)) throw err;
    clearCookies(res);
    throw ApiError.unauthorized('Your session has ended, please sign in again', 'refresh_failed');
  }
  res.json({ success: true });
});

export const logout = asyncHandler(async (req, res) => {
  const id = sessionIdFromRefreshCookie(req);
  if (id) await revokeSession(id, 'logout');
  clearCookies(res);
  res.json({ success: true });
});

export const logoutAll = asyncHandler(async (req, res) => {
  const count = await revokeAllSessions(req.user._id);
  if (req.user.role === ROLES.ADMIN) audit(req, 'auth.logout_all', { summary: `Signed out ${count} sessions` });
  clearCookies(res);
  res.json({ success: true, revoked: count });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

/* ---------------------------- email verification --------------------------- */

export const verifyEmail = asyncHandler(async (req, res) => {
  const record = await consumeToken(req.body.token, ONE_TIME_TOKEN.VERIFY_EMAIL.type);
  if (!record) throw ApiError.badRequest('This link is invalid or has expired. Request a new one from your dashboard.');
  await User.updateOne({ _id: record.user, emailVerifiedAt: null }, { emailVerifiedAt: new Date() });
  res.json({ success: true });
});

export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.emailVerifiedAt) return res.json({ success: true, alreadyVerified: true });
  await sendVerification(req.user);
  res.json({ success: true });
});

/* ------------------------------ password reset ----------------------------- */

// Same response whether or not the account exists.
export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user) {
    const token = await issueToken(user._id, ONE_TIME_TOKEN.RESET_PASSWORD);
    await mail.resetPassword(user, token);
  }
  res.json({ success: true, message: 'If that email has an account, a reset link is on its way.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const record = await consumeToken(req.body.token, ONE_TIME_TOKEN.RESET_PASSWORD.type);
  if (!record) throw ApiError.badRequest('This reset link is invalid or has expired. Request a new one.');

  const user = await User.findById(record.user).select('+password +failedLogins +lockedUntil');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired. Request a new one.');

  user.password = req.body.password;
  user.failedLogins = 0;
  user.lockedUntil = undefined;
  // Clicking the emailed link proves they own the inbox.
  if (!user.emailVerifiedAt) user.emailVerifiedAt = new Date();
  await user.save();

  await revokeAllSessions(user._id, { reason: 'password_reset' });
  clearCookies(res);
  mail.passwordChanged(user);
  res.json({ success: true });
});
