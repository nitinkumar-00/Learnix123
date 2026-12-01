const express = require('express');
const skillController = require('../controllers/skill.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateSkillProgressValidator } = require('../validators/skill.validator');

const router = express.Router();

router.use(protect);

router.get('/', skillController.listSkills);
router.get('/recommendations', skillController.getRecommendations);
router.post('/:id/progress', updateSkillProgressValidator, validate, skillController.updateProgress);

module.exports = router;
