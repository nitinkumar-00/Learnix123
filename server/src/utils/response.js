function sendSuccess(res, { statusCode = 200, data = null, message = 'Success' } = {}) {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
  });
}

function sendError(res, { statusCode = 500, message = 'Internal server error', errors = undefined } = {}) {
  const payload = {
    success: false,
    message,
  };
  if (errors && Array.isArray(errors) && errors.length > 0) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendError,
};
