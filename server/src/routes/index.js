import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import providerRoutes from './provider.routes.js';
import adminRoutes from './admin.routes.js';
import fileRoutes from './file.routes.js';
import accountRoutes from './account.routes.js';
import { submitContact } from '../controllers/contact.controller.js';
import { validate } from '../middleware/validate.js';
import { contactLimiter } from '../middleware/security.js';
import { contactSchema } from '../validators/schemas.js';
import { outbox, mailStatus } from '../services/email.service.js';
import { CATEGORIES, DOCUMENT_KINDS, MAX_DOCUMENTS } from '../config/constants.js';
import env from '../config/env.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'up' : 'down',
    mail: mailStatus.driver === 'outbox' ? 'outbox' : mailStatus.ready ? 'up' : 'down',
    uptime: Math.round(process.uptime()),
  });
});

// Static lookup data the client needs to render forms. Public on purpose.
router.get('/meta', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=3600');
  res.json({
    success: true,
    categories: CATEGORIES,
    documentKinds: DOCUMENT_KINDS,
    maxDocuments: MAX_DOCUMENTS,
    maxFileSizeMb: env.MAX_FILE_SIZE_MB,
  });
});

router.post('/contact', contactLimiter, validate({ body: contactSchema }), submitContact);

if (env.ENABLE_DEV_MAILBOX && !env.isProd) {
  router.get('/dev/mailbox', (req, res) => {
    const to = String(req.query.to || '').toLowerCase();
    res.json({
      items: outbox
        .filter((m) => !to || m.to === to)
        .map(({ to: t, subject, link, at }) => ({ to: t, subject, link, at })),
    });
  });
}

router.use('/auth', authRoutes);
router.use('/account', accountRoutes);
router.use('/providers', providerRoutes);
router.use('/admin', adminRoutes);
router.use('/files', fileRoutes);

export default router;
