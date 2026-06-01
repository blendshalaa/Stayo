const { ZodError } = require('zod');

/**
 * Centralized error handler middleware.
 * Catches all unhandled errors and returns a consistent response.
 */
function errorHandler(err, _req, res, _next) {
  console.error(`[ERROR] ${err.message}`, err.stack);

  // Zod validation errors
  if (err instanceof ZodError) {
    const formatted = (err.issues || err.errors || []).map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return res.status(422).json({
      success: false,
      data: null,
      error: 'Validation failed',
      details: formatted,
    });
  }

  // Prisma known request errors
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      data: null,
      error: `Unique constraint violation on: ${err.meta?.target?.join(', ')}`,
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      data: null,
      error: 'Record not found.',
    });
  }

  // Custom API errors
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      data: null,
      error: err.message,
    });
  }

  // Fallback
  return res.status(500).json({
    success: false,
    data: null,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
}

/**
 * Custom API error class for throwing with a specific status code.
 */
class ApiError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'ApiError';
  }
}

module.exports = { errorHandler, ApiError };
