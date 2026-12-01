const express = require('express');
const submissionController = require('../controllers/submission.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { executionLimiter } = require('../middleware/rateLimiters');
const { runCodeValidator, submitCodeValidator } = require('../validators/submission.validator');

const router = express.Router();

router.use(protect);

router.post('/run', executionLimiter, runCodeValidator, validate, submissionController.runCode);
router.post('/submit', executionLimiter, submitCodeValidator, validate, submissionController.submitCode);
router.get('/mine', submissionController.listMine);
router.get('/:id', submissionController.getById);

module.exports = router;
