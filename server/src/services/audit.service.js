import AuditLog from '../models/AuditLog.js';
import logger from '../lib/logger.js';
import { clientIp, userAgent } from '../lib/helpers.js';

// Audit writes should never take a request down with them.
export async function audit(req, action, { target, targetType, summary } = {}) {
  try {
    await AuditLog.create({
      actor: req.user?._id,
      actorEmail: req.user?.email,
      action,
      targetType,
      targetId: target,
      summary,
      ip: clientIp(req),
      userAgent: userAgent(req),
    });
  } catch (err) {
    logger.error('Failed to write audit log', { action, err });
  }
}
