import { Router } from 'express';
import { streamFile } from '../controllers/file.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { fileParamSchema } from '../validators/schemas.js';

const router = Router();

router.get('/:providerId/:fileId', requireAuth, validate({ params: fileParamSchema }), streamFile);

export default router;
