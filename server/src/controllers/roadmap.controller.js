const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const roadmapService = require('../services/roadmap.service');

const listRoadmaps = asyncHandler(async (req, res) => {
  const roadmaps = await roadmapService.listRoadmaps(req.user.id, req.query);
  return sendSuccess(res, { data: { roadmaps }, message: 'Roadmaps fetched' });
});

const getRoadmapBySlug = asyncHandler(async (req, res) => {
  const roadmap = await roadmapService.getRoadmapBySlug(req.user.id, req.params.slug);
  return sendSuccess(res, { data: { roadmap }, message: 'Roadmap fetched' });
});

const startRoadmap = asyncHandler(async (req, res) => {
  const roadmap = await roadmapService.startRoadmap(req.user.id, req.params.slug);
  return sendSuccess(res, { data: { roadmap }, message: 'Roadmap started' });
});

const toggleStep = asyncHandler(async (req, res) => {
  const roadmap = await roadmapService.toggleRoadmapStep(
    req.user.id,
    req.params.slug,
    req.params.stepId,
    req.body
  );
  return sendSuccess(res, { data: { roadmap }, message: 'Roadmap step updated' });
});

const getNextRecommendations = asyncHandler(async (req, res) => {
  const data = await roadmapService.getNextRecommendations(req.user.id);
  return sendSuccess(res, { data, message: 'Roadmap recommendations fetched' });
});

module.exports = {
  listRoadmaps,
  getRoadmapBySlug,
  startRoadmap,
  toggleStep,
  getNextRecommendations,
};
