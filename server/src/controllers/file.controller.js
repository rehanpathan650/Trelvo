import Provider from '../models/Provider.js';
import ApiError from '../lib/ApiError.js';
import { asyncHandler } from '../lib/helpers.js';
import { openReadStream, fileExists } from '../services/storage.service.js';
import { ROLES } from '../config/constants.js';
import logger from '../lib/logger.js';
import { audit } from '../services/audit.service.js';

// Streams an uploaded file back to its owner or to an admin. Nobody else.
export const streamFile = asyncHandler(async (req, res) => {
  const { providerId, fileId } = req.params;

  const provider = await Provider.findById(providerId).select('user photo documents');
  // Same 404 for "doesn't exist" and "not yours" so ids can't be probed.
  if (!provider) throw ApiError.notFound('File not found');

  const isOwner = provider.user.equals(req.user._id);
  const isAdmin = req.user.role === ROLES.ADMIN;
  if (!isOwner && !isAdmin) throw ApiError.notFound('File not found');

  const file = provider.findFile(fileId);
  if (!file || !(await fileExists(file.storedName))) throw ApiError.notFound('File not found');

  if (isAdmin && !isOwner && file.kind) {
    audit(req, 'document.viewed', { target: provider._id, targetType: 'provider', summary: file.originalName });
  }

  const disposition = req.query.download === '1' ? 'attachment' : 'inline';
  const encodedName = encodeURIComponent(file.originalName);

  res.set({
    'Content-Type': file.mimeType,
    'Content-Length': file.size,
    'Content-Disposition': `${disposition}; filename*=UTF-8''${encodedName}`,
    'Cache-Control': 'private, max-age=300',
    'X-Content-Type-Options': 'nosniff',
    // Even if someone managed to smuggle markup in, it can't run.
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
  });

  const stream = await openReadStream(file.storedName);
  stream.on('error', (err) => {
    logger.error(`Failed streaming ${file.storedName}: ${err.message}`);
    if (!res.headersSent) res.status(500);
    res.end();
  });
  stream.pipe(res);
});
