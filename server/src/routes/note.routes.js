const express = require('express');
const noteController = require('../controllers/note.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createNoteValidator, updateNoteValidator } = require('../validators/note.validator');

const router = express.Router();

router.use(protect);

router.get('/', noteController.listNotes);
router.get('/subjects', noteController.listSubjects);
router.post('/', createNoteValidator, validate, noteController.createNote);
router.get('/:id', noteController.getNoteById);
router.put('/:id', updateNoteValidator, validate, noteController.updateNote);
router.delete('/:id', noteController.deleteNote);

module.exports = router;
