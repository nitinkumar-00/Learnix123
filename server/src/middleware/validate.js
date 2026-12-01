const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: false }).map((err) => ({
    field: err.path || err.param || 'body',
    message: err.msg,
  }));

  return next(ApiError.unprocessable('Validation failed', errors));
}

module.exports = validate;
