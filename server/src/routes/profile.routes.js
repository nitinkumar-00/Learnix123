const express = require('express');
const profileController = require('../controllers/profile.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { updateProfileValidator } = require('../validators/profile.validator');

const router = express.Router();

router.use(protect);

router.get('/', profileController.getProfile);
router.put('/', updateProfileValidator, validate, profileController.updateProfile);
router.get('/summary', profileController.getProfileSummary);

module.exports = router;
