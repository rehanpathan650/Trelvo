import { Router } from 'express';
import * as provider from '../controllers/provider.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { singleFile, verifyFile } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/security.js';
import { profileUpdateSchema, documentUploadSchema, docParamSchema } from '../validators/schemas.js';
import { IMAGE_MIMES, DOCUMENT_MIMES } from '../lib/fileSignature.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.PROVIDER));

router.get('/me', provider.getMyProfile);
router.patch('/me', validate({ body: profileUpdateSchema }), provider.updateMyProfile);

router.post('/me/photo', uploadLimiter, singleFile('photo'), verifyFile(IMAGE_MIMES), provider.uploadPhoto);

router.post(
  '/me/documents',
  uploadLimiter,
  singleFile('document'),
  validate({ body: documentUploadSchema }),
  verifyFile(DOCUMENT_MIMES),
  provider.uploadDocument,
);
router.delete('/me/documents/:docId', validate({ params: docParamSchema }), provider.deleteDocument);

router.post('/me/submit', provider.submitApplication);

export default router;
