const env = require('../config/env');
const { sendError } = require('../utils/response');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `File exceeds maximum allowed size of ${env.maxUploadMb} MB`;
    } else {
      message = err.message || 'File upload error';
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 422;
    message = 'Validation failed';
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'resource'} format`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldName = fields[0] || 'resource';
    message = `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} already exists`;
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON request body';
  }

  if (statusCode >= 500 && !env.isTest) {
    if (err.isOperational && statusCode === 503) {
      console.warn(`[503] ${message}`);
    } else {
      console.error('[error]', err);
    }
  }

  if (env.isProd && statusCode >= 500) {
    message = 'Internal server error';
    errors = undefined;
  }

  return sendError(res, { statusCode, message, errors });
}

module.exports = errorHandler;
