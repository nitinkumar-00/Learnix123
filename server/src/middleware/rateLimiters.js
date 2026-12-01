const rateLimit = require('express-rate-limit');
const env = require('../config/env');

function buildLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.isTest,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });
}

const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: 'Too many requests, please try again later.',
});

const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please wait 15 minutes.',
});

const executionLimiter = buildLimiter({
  windowMs: 60 * 1000,
  max: 25,
  message: 'Too many code executions. Please wait a minute before trying again.',
});

const uploadLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many file uploads. Please try again later.',
});

module.exports = {
  apiLimiter,
  authLimiter,
  executionLimiter,
  uploadLimiter,
};
