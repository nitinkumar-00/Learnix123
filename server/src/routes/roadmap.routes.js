const express = require('express');
const roadmapController = require('../controllers/roadmap.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { toggleStepValidator } = require('../validators/roadmap.validator');

const router = express.Router();

router.use(protect);

router.get('/', roadmapController.listRoadmaps);
router.get('/recommendations/next', roadmapController.getNextRecommendations);
router.get('/:slug', roadmapController.getRoadmapBySlug);
router.post('/:slug/start', roadmapController.startRoadmap);
router.post('/:slug/steps/:stepId/toggle', toggleStepValidator, validate, roadmapController.toggleStep);

module.exports = router;
