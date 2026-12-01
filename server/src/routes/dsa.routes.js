const express = require('express');
const dsaController = require('../controllers/dsa.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { toggleDsaValidator } = require('../validators/dsa.validator');

const router = express.Router();

router.use(protect);

router.get('/', dsaController.listTopics);
router.get('/progress', dsaController.getProgressSummary);
router.get('/:slug', dsaController.getTopicBySlug);
router.post('/:slug/toggle', toggleDsaValidator, validate, dsaController.toggleProgress);

module.exports = router;
