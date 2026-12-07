import multer from 'multer';
import env from '../config/env.js';
import ApiError from '../lib/ApiError.js';
import logger from '../lib/logger.js';
import { detectFileType } from '../lib/fileSignature.js';
import { scanBuffer } from '../services/scanner.service.js';

// Memory storage on purpose: we inspect the bytes before anything is stored.
const memory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxFileBytes, files: 1, fields: 5, fieldSize: 1024, parts: 6 },
});

export const singleFile = (field) => memory.single(field);

// Runs after multer. The declared mimetype and extension are ignored; the
// magic bytes decide what the file is, then the optional virus scan runs.
export const verifyFile = (allowedMimes) => async (req, _res, next) => {
  if (!req.file) return next(ApiError.badRequest('Please attach a file'));

  const detected = detectFileType(req.file.buffer);
  if (!detected || !allowedMimes.includes(detected.mime)) {
    const allowed = allowedMimes.map((m) => m.split('/')[1].toUpperCase().replace('JPEG', 'JPG')).join(', ');
    return next(ApiError.badRequest(`That file type isn't supported. Allowed: ${allowed}`));
  }

  try {
    const result = await scanBuffer(req.file.buffer);
    if (!result.clean) {
      logger.warn('Upload rejected by virus scanner', { signature: result.signature, user: req.user?.id });
      return next(ApiError.badRequest('This file was flagged by our virus scanner'));
    }
  } catch (err) {
    logger.error('Virus scan failed', { err });
    return next(new ApiError(503, 'File scanning is unavailable right now. Try again shortly.'));
  }

  req.file.detected = detected;
  req.file.safeName =
    req.file.originalname
      .replace(/[\\/]/g, '_')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .slice(0, 120) || `upload.${detected.ext}`;
  next();
};
