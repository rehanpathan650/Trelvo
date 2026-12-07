import { Router } from 'express';
import * as account from '../controllers/account.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/security.js';
import {
  idParamSchema,
  changePasswordSchema,
  confirmPasswordSchema,
  totpSchema,
  disableTwoFactorSchema,
} from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router.get('/sessions', account.listSessions);
router.delete('/sessions/:id', validate({ params: idParamSchema }), account.revokeOneSession);
router.post('/password', authLimiter, validate({ body: changePasswordSchema }), account.changePassword);
router.delete('/', authLimiter, validate({ body: confirmPasswordSchema }), account.deleteAccount);

router.post('/2fa/setup', account.setupTwoFactor);
router.post('/2fa/enable', authLimiter, validate({ body: totpSchema }), account.enableTwoFactor);
router.post('/2fa/disable', authLimiter, validate({ body: disableTwoFactorSchema }), account.disableTwoFactor);

export default router;
