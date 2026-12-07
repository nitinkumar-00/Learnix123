const express = require('express');
const courseController = require('../controllers/course.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', courseController.listCourses);
router.put('/:slug/video', courseController.updateCourseVideo);

module.exports = router;
