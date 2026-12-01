const { body } = require('express-validator');

const MAX_SOURCE_BYTES = 65536;

const baseCodeChecks = [
  body('problemId').isMongoId().withMessage('Valid problemId is required'),
  body('language')
    .isIn(['cpp', 'java', 'python', 'javascript'])
    .withMessage('Language must be one of cpp, java, python, javascript'),
  body('sourceCode')
    .isString()
    .withMessage('Source code is required')
    .custom((val) => {
      if (!val || !val.trim()) {
        throw new Error('Source code cannot be empty');
      }
      if (Buffer.byteLength(val, 'utf8') > MAX_SOURCE_BYTES) {
        throw new Error('Source code cannot exceed 64 KB');
      }
      return true;
    }),
];

const runCodeValidator = [
  ...baseCodeChecks,
  body('useCustomInput').optional().isBoolean(),
  body('customInput').optional().isString().isLength({ max: 16384 }),
];

const submitCodeValidator = [...baseCodeChecks];

module.exports = {
  MAX_SOURCE_BYTES,
  runCodeValidator,
  submitCodeValidator,
};
