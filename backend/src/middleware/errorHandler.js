const createError = (statusCode, message, errors = []) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.status = statusCode;
  error.errors = errors;
  return error;
};

const notFound = (req, res, next) => {
  next(createError(404, `API route not found: ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';
  const errors = Array.isArray(err.errors) ? err.errors : [];

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', { url: req.originalUrl, message, errors });
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

module.exports = { createError, notFound, errorHandler };
