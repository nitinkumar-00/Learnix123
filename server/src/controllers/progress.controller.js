const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const progressService = require('../services/progress.service');

const getOverview = asyncHandler(async (req, res) => {
  const overview = await progressService.getOverview(req.user.id);
  return sendSuccess(res, {
    data: { overview },
    message: 'Progress overview fetched',
  });
});

const getActivity = asyncHandler(async (req, res) => {
  const range = req.query.range === 'month' ? 'month' : 'week';
  const activity = await progressService.getActivitySeries(req.user.id, range);
  return sendSuccess(res, {
    data: activity,
    message: 'Activity series fetched',
  });
});

const getWeeklySummary = asyncHandler(async (req, res) => {
  const summary = await progressService.getPeriodSummary(req.user.id, 'weekly');
  return sendSuccess(res, {
    data: { summary },
    message: 'Weekly summary fetched',
  });
});

const getMonthlySummary = asyncHandler(async (req, res) => {
  const summary = await progressService.getPeriodSummary(req.user.id, 'monthly');
  return sendSuccess(res, {
    data: { summary },
    message: 'Monthly summary fetched',
  });
});

module.exports = {
  getOverview,
  getActivity,
  getWeeklySummary,
  getMonthlySummary,
};
