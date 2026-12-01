const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const resumeService = require('../services/resumeAnalyzer.service');

const uploadResume = asyncHandler(async (req, res) => {
  const resume = await resumeService.uploadResume(req.user.id, req.file);
  return sendSuccess(res, {
    statusCode: 201,
    data: { resume },
    message: 'Resume uploaded successfully',
  });
});

const analyzeResume = asyncHandler(async (req, res) => {
  const analysis = await resumeService.analyzeResume(req.user.id, req.params.resumeId);
  return sendSuccess(res, {
    statusCode: 201,
    data: { analysis },
    message: 'Resume analyzed successfully',
  });
});

const listResumes = asyncHandler(async (req, res) => {
  const resumes = await resumeService.listMyResumes(req.user.id);
  return sendSuccess(res, { data: { resumes }, message: 'Resumes fetched' });
});

const listAnalyses = asyncHandler(async (req, res) => {
  const analyses = await resumeService.listMyAnalyses(req.user.id);
  return sendSuccess(res, { data: { analyses }, message: 'Resume analyses fetched' });
});

const getAnalysisById = asyncHandler(async (req, res) => {
  const analysis = await resumeService.getAnalysisById(req.user.id, req.params.id);
  return sendSuccess(res, { data: { analysis }, message: 'Resume analysis fetched' });
});

const downloadAnalysis = asyncHandler(async (req, res) => {
  const analysis = await resumeService.getAnalysisById(req.user.id, req.params.id);
  const format = (req.query.format || 'pdf').toLowerCase();

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="resume-analysis-${analysis._id}.json"`);
    return res.send(JSON.stringify(analysis, null, 2));
  }

  const pdfBuffer = await resumeService.buildAnalysisPdfBuffer(analysis);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="resume-analysis-${analysis._id}.pdf"`);
  return res.send(pdfBuffer);
});

const deleteResume = asyncHandler(async (req, res) => {
  await resumeService.deleteResume(req.user.id, req.params.id);
  return sendSuccess(res, { message: 'Resume deleted successfully' });
});

module.exports = {
  uploadResume,
  analyzeResume,
  listResumes,
  listAnalyses,
  getAnalysisById,
  downloadAnalysis,
  deleteResume,
};
