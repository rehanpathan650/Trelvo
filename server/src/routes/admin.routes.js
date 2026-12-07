import { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listProvidersSchema, idParamSchema, reviewSchema, activitySchema, pageSchema } from '../validators/schemas.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/stats', admin.getStats);
router.get('/providers', validate({ query: listProvidersSchema }), admin.listProviders);
router.get('/providers/:id', validate({ params: idParamSchema }), admin.getProvider);
router.patch('/providers/:id/status', validate({ params: idParamSchema, body: reviewSchema }), admin.reviewProvider);
router.get('/activity', validate({ query: activitySchema }), admin.listActivity);
router.get('/messages', validate({ query: pageSchema }), admin.listMessages);

export default router;
