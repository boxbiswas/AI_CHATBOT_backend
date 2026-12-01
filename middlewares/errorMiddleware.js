import env from '../config/env.js';
import AppError from '../utils/AppError.js';

export const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  if (err?.type === 'entity.parse.failed') {
    return new AppError('Invalid JSON payload', 400);
  }

  if (err?.type === 'entity.too.large') {
    return new AppError('Request payload is too large', 413);
  }

  if (err?.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return new AppError(errors[0]?.message || 'Validation failed', 400, errors);
  }

  if (err?.name === 'CastError') {
    return new AppError(`Invalid ${err.path || 'ID'} format`, 400);
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return new AppError(`Duplicate value for ${field}`, 409);
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'NotBeforeError') {
    return new AppError('Invalid authentication token', 401);
  }

  if (err?.name === 'TokenExpiredError') {
    return new AppError('Authentication token has expired', 401);
  }

  if (
    err?.name === 'MongooseServerSelectionError' ||
    err?.name === 'MongoNetworkError' ||
    err?.name === 'MongoNotConnectedError' ||
    /Client must be connected|before initial connection is complete/i.test(err?.message || '')
  ) {
    return new AppError('Database service is currently unavailable. Please try again shortly.', 503);
  }

  return new AppError(err?.message || 'Internal server error', err?.statusCode || 500);
};

export const errorHandler = (err, _req, res, _next) => {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('Unhandled error:', err);
  }

  const response = {
    success: false,
    message: normalized.message,
  };

  if (normalized.errors) {
    response.errors = normalized.errors;
  }

  if (env.nodeEnv === 'development' && normalized.statusCode >= 500 && err?.stack) {
    response.stack = err.stack;
  }

  res.status(normalized.statusCode).json(response);
};
