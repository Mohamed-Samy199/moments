export class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message, details) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = 'Authentication is required.') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'You are not allowed to perform this action.') {
    return new ApiError(403, message);
  }

  static notFound(message = 'Resource not found.') {
    return new ApiError(404, message);
  }

  static conflict(message = 'The request conflicts with existing data.') {
    return new ApiError(409, message);
  }

  static serviceUnavailable(message = 'The service is temporarily unavailable.') {
    return new ApiError(503, message);
  }
}
