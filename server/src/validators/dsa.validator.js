const { body } = require('express-validator');

const toggleDsaValidator = [
  body('subtopicId').optional().isMongoId().withMessage('Invalid subtopicId'),
  body('completed').optional().isBoolean().withMessage('completed must be a boolean'),
];

module.exports = { toggleDsaValidator };
