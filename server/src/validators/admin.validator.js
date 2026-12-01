const { body } = require('express-validator');
const Skill = require('../models/Skill');
const Event = require('../models/Event');

const updateUserValidator = [
  body('role').optional().isIn(['student', 'admin']).withMessage('Role must be student or admin'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
];

const problemValidator = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 160 }),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('difficulty').isIn(['Easy', 'Medium', 'Hard']).withMessage('Difficulty must be Easy, Medium, or Hard'),
  body('sampleTestCases')
    .isArray({ min: 1 })
    .withMessage('At least one sample test case is required'),
  body('sampleTestCases.*.expectedOutput')
    .isString()
    .notEmpty()
    .withMessage('Sample test case expectedOutput is required'),
  body('hiddenTestCases').optional().isArray(),
  body('scheduledDate')
    .optional({ values: 'falsy' })
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('scheduledDate must be YYYY-MM-DD'),
  body('timeLimitSec').optional().isInt({ min: 1, max: 15 }),
  body('memoryLimitMb').optional().isInt({ min: 32, max: 1024 }),
];

const dsaTopicValidator = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 120 }),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('order').optional().isInt({ min: 1 }),
  body('difficultyLevel').optional().isIn(['Beginner', 'Intermediate', 'Advanced']),
];

const roadmapValidator = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 140 }),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('level').optional().isIn(['Beginner', 'Intermediate', 'Advanced']),
  body('estimatedWeeks').optional().isInt({ min: 1 }),
  body('steps').optional().isArray(),
];

const skillValidator = [
  body('name').trim().notEmpty().withMessage('Skill name is required').isLength({ max: 120 }),
  body('category').isIn(Skill.SKILL_CATEGORIES).withMessage('Invalid skill category'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('level').optional().isIn(['Beginner', 'Intermediate', 'Advanced']),
];

const eventValidator = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 160 }),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('type').isIn(Event.EVENT_TYPES).withMessage('Invalid event type'),
  body('mode').isIn(['online', 'offline']).withMessage('Mode must be online or offline'),
  body('organizer').trim().notEmpty().withMessage('Organizer is required'),
  body('startDate').isISO8601().withMessage('Valid startDate is required'),
  body('endDate').isISO8601().withMessage('Valid endDate is required'),
  body('registrationDeadline').isISO8601().withMessage('Valid registrationDeadline is required'),
  body('capacity').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('Capacity must be >= 1'),
];

module.exports = {
  updateUserValidator,
  problemValidator,
  dsaTopicValidator,
  roadmapValidator,
  skillValidator,
  eventValidator,
};
