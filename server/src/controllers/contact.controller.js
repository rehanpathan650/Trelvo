import ContactMessage from '../models/ContactMessage.js';
import { asyncHandler, clientIp } from '../lib/helpers.js';
import logger from '../lib/logger.js';

export const submitContact = asyncHandler(async (req, res) => {
  const { website, ...data } = req.body;
  // Honeypot filled in: pretend it worked so the bot moves on.
  if (website) {
    logger.info('Contact form honeypot triggered', { ip: clientIp(req) });
    return res.status(202).json({ success: true });
  }
  await ContactMessage.create({ ...data, ip: clientIp(req) });
  res.status(202).json({ success: true });
});
