const express = require('express');
const { getDbHealth } = require('../config/db');
const { isJudge0Configured } = require('../config/judge0');
const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');
const dsaRoutes = require('./dsa.routes');
const problemRoutes = require('./problem.routes');
const submissionRoutes = require('./submission.routes');
const roadmapRoutes = require('./roadmap.routes');
const skillRoutes = require('./skill.routes');
const resumeRoutes = require('./resume.routes');
const noteRoutes = require('./note.routes');
const eventRoutes = require('./event.routes');
const notificationRoutes = require('./notification.routes');
const progressRoutes = require('./progress.routes');
const adminRoutes = require('./admin.routes');
const courseRoutes = require('./course.routes');

const router = express.Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: 'Learnix API v1',
      health: '/api/v1/health',
    },
    message: 'Learnix API v1 is running',
  });
});

router.get('/health', (_req, res) => {
  const db = getDbHealth();
  const statusCode = db.connected ? 200 : 503;
  res.status(statusCode).json({
    success: db.connected,
    data: {
      status: db.connected ? 'ok' : 'degraded',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      db,
      judge0Configured: isJudge0Configured(),
    },
    message: db.connected ? 'Learnix API is healthy' : 'Database is not connected',
  });
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/dsa', dsaRoutes);
router.use('/problems', problemRoutes);
router.use('/submissions', submissionRoutes);
router.use('/roadmaps', roadmapRoutes);
router.use('/skills', skillRoutes);
router.use('/resume', resumeRoutes);
router.use('/notes', noteRoutes);
router.use('/events', eventRoutes);
router.use('/notifications', notificationRoutes);
router.use('/progress', progressRoutes);
router.use('/admin', adminRoutes);
router.use('/courses', courseRoutes);

module.exports = router;
