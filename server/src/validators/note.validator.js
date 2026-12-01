const { body } = require('express-validator');
const Note = require('../models/Note');

const createNoteValidator = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 160 }),
  body('content').trim().notEmpty().withMessage('Content is required').isLength({ max: 30000 }),
  body('subject').trim().notEmpty().withMessage('Subject is required').isLength({ max: 80 }),
  body('topic').optional().trim().isLength({ max: 100 }),
  body('category').optional().isIn(Note.NOTE_CATEGORIES).withMessage('Invalid note category'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('tags.*').optional().isString().trim().isLength({ max: 40 }),
  body('isPinned').optional().isBoolean(),
];

const updateNoteValidator = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: 160 }),
  body('content').optional().trim().notEmpty().withMessage('Content cannot be empty').isLength({ max: 30000 }),
  body('subject').optional().trim().notEmpty().withMessage('Subject cannot be empty').isLength({ max: 80 }),
  body('topic').optional().trim().isLength({ max: 100 }),
  body('category').optional().isIn(Note.NOTE_CATEGORIES).withMessage('Invalid note category'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('tags.*').optional().isString().trim().isLength({ max: 40 }),
  body('isPinned').optional().isBoolean(),
];

module.exports = {
  createNoteValidator,
  updateNoteValidator,
};
