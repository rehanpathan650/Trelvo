export default class ApiError extends Error {
  constructor(status, message, { details, code } = {}) {
    super(message);
    this.status = status;
    this.details = details;
    this.code = code;
  }

  static badRequest(msg = 'Bad request', details) {
    return new ApiError(400, msg, { details });
  }

  static unauthorized(msg = 'Please sign in to continue', code) {
    return new ApiError(401, msg, { code });
  }

  static forbidden(msg = "You don't have access to this", code) {
    return new ApiError(403, msg, { code });
  }

  static notFound(msg = 'Not found') {
    return new ApiError(404, msg);
  }

  static conflict(msg = 'Conflict') {
    return new ApiError(409, msg);
  }

  static tooMany(msg = 'Too many requests, slow down a little') {
    return new ApiError(429, msg);
  }
}
