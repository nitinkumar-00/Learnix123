const { body } = require('express-validator');

const toggleStepValidator = [
  body('completed').optional().isBoolean().withMessage('completed must be a boolean'),
];

module.exports = { toggleStepValidator };
