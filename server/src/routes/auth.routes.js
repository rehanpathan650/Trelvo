import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter, emailLimiter, emailTargetLimiter } from '../middleware/security.js';
import {
  registerSchema,
  loginSchema,
  twoFactorLoginSchema,
  emailOnlySchema,
  tokenSchema,
  resetPasswordSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), auth.register);
router.post('/login', authLimiter, validate({ body: loginSchema }), auth.login);
router.post('/login/2fa', authLimiter, validate({ body: twoFactorLoginSchema }), auth.loginTwoFactor);
router.post('/refresh', auth.refresh);
router.post('/logout', auth.logout);
router.post('/logout-all', requireAuth, auth.logoutAll);
router.get('/me', requireAuth, auth.me);

router.post('/verify-email', authLimiter, validate({ body: tokenSchema }), auth.verifyEmail);
router.post('/verify-email/resend', emailLimiter, requireAuth, emailTargetLimiter, auth.resendVerification);
router.post(
  '/forgot-password',
  emailLimiter,
  validate({ body: emailOnlySchema }),
  emailTargetLimiter,
  auth.forgotPassword,
);
router.post('/reset-password', authLimiter, validate({ body: resetPasswordSchema }), auth.resetPassword);

export default router;
