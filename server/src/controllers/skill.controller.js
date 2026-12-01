const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const skillService = require('../services/skill.service');

const listSkills = asyncHandler(async (req, res) => {
  const data = await skillService.listSkills(req.user.id, req.query);
  return sendSuccess(res, { data, message: 'Skills fetched' });
});

const updateProgress = asyncHandler(async (req, res) => {
  const skill = await skillService.updateSkillProgress(req.user.id, req.params.id, req.body);
  return sendSuccess(res, { data: { skill }, message: 'Skill progress updated' });
});

const getRecommendations = asyncHandler(async (req, res) => {
  const recommendations = await skillService.getSkillRecommendations(req.user.id);
  return sendSuccess(res, { data: { recommendations }, message: 'Skill recommendations fetched' });
});

module.exports = {
  listSkills,
  updateProgress,
  getRecommendations,
};
