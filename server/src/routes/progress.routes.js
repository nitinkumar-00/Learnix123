const express = require('express');
const progressController = require('../controllers/progress.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/overview', progressController.getOverview);
router.get('/activity', progressController.getActivity);
router.get('/summary/weekly', progressController.getWeeklySummary);
router.get('/summary/monthly', progressController.getMonthlySummary);

module.exports = router;
