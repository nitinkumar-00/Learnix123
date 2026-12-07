const { body } = require('express-validator');

const optionalUrl = (field) =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage(`${field} must be a valid URL starting with http:// or https://`);

const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone cannot exceed 20 characters'),
  body('college').optional().trim().isLength({ max: 160 }),
  body('branch').optional().trim().isLength({ max: 120 }),
  body('year').optional().trim().isLength({ max: 30 }),
  body('rollNumber').optional().trim().isLength({ max: 50 }),
  body('bio').optional().trim().isLength({ max: 1000 }),
  body('targetRole')
    .optional()
    .isIn(['', 'Web Developer', 'Software Engineer/SDE', 'Data/Backend'])
    .withMessage('Invalid target role'),
  body('currentLevel')
    .optional()
    .isIn(['', 'Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Invalid current level'),
  body('skills').optional().isArray().withMessage('Skills must be an array'),
  body('skills.*').optional().isString().trim().isLength({ min: 1, max: 60 }),
  body('education').optional().isArray().withMessage('Education must be an array'),
  body('education.*.degree')
    .if(body('education').exists())
    .trim()
    .notEmpty()
    .withMessage('Degree is required'),
  body('education.*.institution')
    .if(body('education').exists())
    .trim()
    .notEmpty()
    .withMessage('Institution is required'),
  body('education.*.startYear')
    .optional({ values: 'null' })
    .isInt({ min: 1970, max: 2100 })
    .withMessage('Invalid start year'),
  body('education.*.endYear')
    .optional({ values: 'null' })
    .isInt({ min: 1970, max: 2100 })
    .withMessage('Invalid end year'),
  optionalUrl('links.github'),
  optionalUrl('links.linkedin'),
  optionalUrl('links.portfolio'),
  optionalUrl('avatarUrl'),
  body('pinnedSubjects').optional().isArray().withMessage('pinnedSubjects must be an array'),
  body('pinnedSubjects.*.slug').optional().isString().trim().notEmpty(),
  body('pinnedSubjects.*.title').optional().isString().trim().notEmpty(),
  body('pinnedSubjects.*.kind').optional().isIn(['dsa', 'roadmap', 'skill']),
  body('pinnedSubjects.*.to').optional().isString().trim().notEmpty(),
  body('customVideoLinks').optional().isArray().withMessage('customVideoLinks must be an array'),
  body('customVideoLinks.*.key').optional().isString().trim().notEmpty(),
  body('customVideoLinks.*.videoUrl')
    .optional()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Video link must start with http:// or https://'),
];

module.exports = { updateProfileValidator };
