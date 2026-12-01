const express = require('express');
const problemController = require('../controllers/problem.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listProblemsValidator } = require('../validators/problem.validator');

const router = express.Router();

router.use(protect);

router.get('/', listProblemsValidator, validate, problemController.listProblems);
router.get('/daily', problemController.getDailyProblem);
router.get('/daily/history', problemController.getDailyHistory);
router.get('/:slug', problemController.getProblemBySlug);

module.exports = router;
