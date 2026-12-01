const express = require('express');
const adminController = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const validate = require('../middleware/validate');
const {
  updateUserValidator,
  problemValidator,
  dsaTopicValidator,
  roadmapValidator,
  skillValidator,
  eventValidator,
} = require('../validators/admin.validator');

const router = express.Router();

router.use(protect, requireRole('admin'));

router.get('/stats', adminController.getStats);
router.get('/activity', adminController.getActivity);
router.post('/jobs/run', adminController.runNotificationJobs);

router.get('/users', adminController.listUsers);
router.put('/users/:id', updateUserValidator, validate, adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

router.get('/problems', adminController.listProblems);
router.post('/problems', problemValidator, validate, adminController.createProblem);
router.put('/problems/:id', problemValidator, validate, adminController.updateProblem);
router.delete('/problems/:id', adminController.deleteProblem);

router.get('/dsa', adminController.listDsa);
router.post('/dsa', dsaTopicValidator, validate, adminController.createDsa);
router.put('/dsa/:id', dsaTopicValidator, validate, adminController.updateDsa);
router.delete('/dsa/:id', adminController.deleteDsa);

router.get('/roadmaps', adminController.listRoadmaps);
router.post('/roadmaps', roadmapValidator, validate, adminController.createRoadmap);
router.put('/roadmaps/:id', roadmapValidator, validate, adminController.updateRoadmap);
router.delete('/roadmaps/:id', adminController.deleteRoadmap);

router.get('/skills', adminController.listSkills);
router.post('/skills', skillValidator, validate, adminController.createSkill);
router.put('/skills/:id', skillValidator, validate, adminController.updateSkill);
router.delete('/skills/:id', adminController.deleteSkill);

router.get('/events', adminController.listEvents);
router.post('/events', eventValidator, validate, adminController.createEvent);
router.put('/events/:id', eventValidator, validate, adminController.updateEvent);
router.delete('/events/:id', adminController.deleteEvent);
router.get('/events/:id/registrations', adminController.getEventRegistrations);

module.exports = router;
