const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const problemService = require('../services/problem.service');

const listProblems = asyncHandler(async (req, res) => {
  const data = await problemService.listProblems(req.user.id, req.query);
  return sendSuccess(res, { data, message: 'Coding problems fetched' });
});

const getDailyProblem = asyncHandler(async (req, res) => {
  const data = await problemService.getDailyProblem(req.user.id);
  return sendSuccess(res, { data, message: 'Daily coding problem fetched' });
});

const getDailyHistory = asyncHandler(async (req, res) => {
  const history = await problemService.getDailyProblemHistory(req.user.id, req.query.days);
  return sendSuccess(res, { data: { history }, message: 'Daily problem history fetched' });
});

const getProblemBySlug = asyncHandler(async (req, res) => {
  const problem = await problemService.getProblemBySlug(req.user.id, req.params.slug);
  return sendSuccess(res, { data: { problem }, message: 'Coding problem fetched' });
});

module.exports = {
  listProblems,
  getDailyProblem,
  getDailyHistory,
  getProblemBySlug,
};
