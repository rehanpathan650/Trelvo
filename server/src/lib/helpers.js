// Express 4 doesn't forward rejected promises to the error handler on its own.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Never drop raw user input into a RegExp.
export const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (str = '') => String(str).replace(/[&<>"']/g, (c) => htmlEntities[c]);

export const clientIp = (req) => req.ip || req.socket?.remoteAddress || 'unknown';

export const userAgent = (req) => (req.get('user-agent') || 'unknown').slice(0, 300);

export const paginate = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});
