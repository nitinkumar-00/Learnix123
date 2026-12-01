const { body } = require('express-validator');

const updateSkillProgressValidator = [
  body('status')
    .optional()
    .isIn(['not_started', 'in_progress', 'completed'])
    .withMessage('status must be not_started, in_progress, or completed'),
  body('percent')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('percent must be an integer between 0 and 100'),
];

module.exports = { updateSkillProgressValidator };
