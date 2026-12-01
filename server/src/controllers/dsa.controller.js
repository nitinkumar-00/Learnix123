const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const dsaService = require('../services/dsa.service');

const listTopics = asyncHandler(async (req, res) => {
  const topics = await dsaService.listTopics(req.user.id, req.query);
  return sendSuccess(res, { data: { topics }, message: 'DSA topics fetched' });
});

const getTopicBySlug = asyncHandler(async (req, res) => {
  const topic = await dsaService.getTopicBySlug(req.user.id, req.params.slug);
  return sendSuccess(res, { data: { topic }, message: 'DSA topic fetched' });
});

const toggleProgress = asyncHandler(async (req, res) => {
  const topic = await dsaService.toggleTopicOrSubtopic(req.user.id, req.params.slug, req.body);
  return sendSuccess(res, { data: { topic }, message: 'DSA progress updated' });
});

const getProgressSummary = asyncHandler(async (req, res) => {
  const summary = await dsaService.getDsaProgressSummary(req.user.id);
  return sendSuccess(res, { data: { summary }, message: 'DSA progress summary fetched' });
});

module.exports = {
  listTopics,
  getTopicBySlug,
  toggleProgress,
  getProgressSummary,
};
