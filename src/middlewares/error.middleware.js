import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.config.js';

export function notFound(req, res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} was not found.`));
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'An unexpected error occurred.';
  let details = error.details;

  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Model validation failed.';
    details = Object.values(error.errors).map(({ path, message: fieldMessage }) => ({
      field: path,
      message: fieldMessage,
    }));
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'The supplied identifier or value is invalid.';
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with this value already exists.';
    details = Object.keys(error.keyPattern ?? {});
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'The access token is invalid or expired.';
  } else if (error.name === 'MulterError') {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = error.code === 'LIMIT_FILE_SIZE'
      ? 'The uploaded file exceeds the allowed size.'
      : 'The uploaded file could not be processed.';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'The request body contains invalid JSON.';
  }

  if (statusCode >= 500 && !error.isOperational) console.error('[api:error]', error);

  const response = {
    success: false,
    message: env.NODE_ENV === 'production' && statusCode >= 500 && !error.isOperational
      ? 'An internal server error occurred.'
      : message,
  };
  if (details !== undefined) response.details = details;
  if (env.NODE_ENV !== 'production' && statusCode >= 500 && !error.isOperational) response.stack = error.stack;

  res.status(statusCode).json(response);
}
