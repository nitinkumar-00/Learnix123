const { query } = require('express-validator');

const listProblemsValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
  query('difficulty').optional().isIn(['Easy', 'Medium', 'Hard', '']).withMessage('Invalid difficulty'),
  query('status').optional().isIn(['solved', 'unsolved', '']).withMessage('Invalid status filter'),
];

module.exports = { listProblemsValidator };
