import mongoose from 'mongoose';
import multer from 'multer';
import env from '../config/env.js';
import logger from '../lib/logger.js';
import ApiError from '../lib/ApiError.js';

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`));
}

function normalize(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return ApiError.badRequest(`File is too large. Max size is ${env.MAX_FILE_SIZE_MB} MB`);
    }
    return ApiError.badRequest(`Upload failed: ${err.message}`);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return ApiError.badRequest('Some fields need your attention', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${err.path}`);
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return ApiError.conflict(field === 'email' ? 'An account with this email already exists' : `Duplicate ${field}`);
  }

  if (err?.type === 'entity.parse.failed') return ApiError.badRequest('Malformed JSON body');
  if (err?.type === 'entity.too.large') return new ApiError(413, 'Request body is too large');

  return null;
}

export function errorHandler(err, req, res, _next) {
  const known = normalize(err);
  const status = known?.status ?? 500;

  if (status >= 500) {
    logger.error(`${req.method} ${req.originalUrl}`, { reqId: req.id, err });
  }

  const body = {
    ...(known?.code ? { code: known.code } : {}),
    success: false,
    message: known?.message ?? 'Something went wrong on our end. Please try again.',
  };
  if (known?.details) body.details = known.details;
  if (!env.isProd && status >= 500) body.stack = err.stack;

  res.status(status).json(body);
}
