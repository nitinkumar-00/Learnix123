const express = require('express');
const resumeController = require('../controllers/resume.controller');
const { protect } = require('../middleware/auth');
const { uploadPdfMiddleware } = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.use(protect);

router.post('/upload', uploadLimiter, uploadPdfMiddleware.single('resume'), resumeController.uploadResume);
router.post('/analyze/:resumeId', resumeController.analyzeResume);
router.get('/', resumeController.listResumes);
router.get('/analyses', resumeController.listAnalyses);
router.get('/analyses/:id', resumeController.getAnalysisById);
router.get('/analyses/:id/download', resumeController.downloadAnalysis);
router.delete('/:id', resumeController.deleteResume);

module.exports = router;
