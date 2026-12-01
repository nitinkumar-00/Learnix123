const CodingProblem = require('../models/CodingProblem');
const ApiError = require('../utils/ApiError');
const { isJudge0Configured } = require('../config/judge0');
const { getIstDateString, getDayIndex, shiftDateString } = require('../utils/dates');
const progressService = require('./progress.service');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listProblems(userId, query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  const filter = { isPublished: true };
  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }
  if (query.tag) {
    filter.topicTags = query.tag;
  }
  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { topicTags: regex }];
  }

  const progress = await progressService.ensureProgress(userId);
  const solvedIds = (progress.solvedProblems || []).map((sp) => sp.problem);
  const solvedSet = new Set(solvedIds.map((id) => id.toString()));

  if (query.status === 'solved') {
    filter._id = { $in: solvedIds };
  } else if (query.status === 'unsolved') {
    filter._id = { $nin: solvedIds };
  }

  const [problems, total, allTags] = await Promise.all([
    CodingProblem.find(filter)
      .select('-hiddenTestCases')
      .populate('dsaTopic', 'title slug')
      .sort({ createdAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    CodingProblem.countDocuments(filter),
    CodingProblem.distinct('topicTags', { isPublished: true }),
  ]);

  const items = problems.map((p) => ({
    ...p,
    _id: p._id.toString(),
    isSolved: solvedSet.has(p._id.toString()),
  }));

  return {
    problems: items,
    tags: allTags.sort(),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getProblemBySlug(userId, slug) {
  const problem = await CodingProblem.findOne({ slug, isPublished: true })
    .select('-hiddenTestCases')
    .populate('dsaTopic', 'title slug')
    .lean();

  if (!problem) {
    throw ApiError.notFound('Coding problem not found');
  }

  const progress = await progressService.ensureProgress(userId);
  const isSolved = (progress.solvedProblems || []).some(
    (sp) => sp.problem.toString() === problem._id.toString()
  );

  return {
    ...problem,
    _id: problem._id.toString(),
    isSolved,
    judge0Configured: isJudge0Configured(),
  };
}

async function resolveDailyProblemForDate(dateStr, publishedPool = null) {
  const scheduled = await CodingProblem.findOne({
    isPublished: true,
    scheduledDate: dateStr,
  })
    .select('-hiddenTestCases')
    .populate('dsaTopic', 'title slug')
    .lean();

  if (scheduled) {
    return { problem: scheduled, isExplicitlyScheduled: true };
  }

  const pool =
    publishedPool ||
    (await CodingProblem.find({ isPublished: true })
      .select('-hiddenTestCases')
      .populate('dsaTopic', 'title slug')
      .sort({ createdAt: 1, _id: 1 })
      .lean());

  if (!pool.length) {
    return { problem: null, isExplicitlyScheduled: false };
  }

  const idx = Math.abs(getDayIndex(dateStr)) % pool.length;
  return { problem: pool[idx], isExplicitlyScheduled: false };
}

async function getDailyProblem(userId) {
  const todayStr = getIstDateString();
  const { problem, isExplicitlyScheduled } = await resolveDailyProblemForDate(todayStr);

  if (!problem) {
    throw ApiError.notFound('No published coding problems available for daily challenge');
  }

  const progress = await progressService.ensureProgress(userId);
  const isSolved = (progress.solvedProblems || []).some(
    (sp) => sp.problem.toString() === problem._id.toString()
  );

  return {
    date: todayStr,
    isExplicitlyScheduled,
    isSolved,
    judge0Configured: isJudge0Configured(),
    problem: {
      ...problem,
      _id: problem._id.toString(),
    },
  };
}

async function getDailyProblemHistory(userId, days = 14) {
  const safeDays = Math.min(30, Math.max(1, Number(days) || 14));
  const todayStr = getIstDateString();
  const dateList = [];
  for (let i = 0; i < safeDays; i += 1) {
    dateList.push(shiftDateString(todayStr, -i));
  }

  const [scheduledProblems, publishedPool, progress] = await Promise.all([
    CodingProblem.find({
      isPublished: true,
      scheduledDate: { $in: dateList },
    })
      .select('title slug difficulty topicTags scheduledDate')
      .lean(),
    CodingProblem.find({ isPublished: true })
      .select('title slug difficulty topicTags createdAt')
      .sort({ createdAt: 1, _id: 1 })
      .lean(),
    progressService.ensureProgress(userId),
  ]);

  const scheduledMap = new Map(scheduledProblems.map((p) => [p.scheduledDate, p]));
  const solvedSet = new Set((progress.solvedProblems || []).map((sp) => sp.problem.toString()));

  const history = [];
  for (const dateStr of dateList) {
    let prob = scheduledMap.get(dateStr);
    let isExplicitlyScheduled = true;
    if (!prob && publishedPool.length > 0) {
      prob = publishedPool[Math.abs(getDayIndex(dateStr)) % publishedPool.length];
      isExplicitlyScheduled = false;
    }
    if (prob) {
      history.push({
        date: dateStr,
        isExplicitlyScheduled,
        isSolved: solvedSet.has(prob._id.toString()),
        problem: {
          _id: prob._id.toString(),
          title: prob.title,
          slug: prob.slug,
          difficulty: prob.difficulty,
          topicTags: prob.topicTags || [],
        },
      });
    }
  }

  return history;
}

module.exports = {
  listProblems,
  getProblemBySlug,
  resolveDailyProblemForDate,
  getDailyProblem,
  getDailyProblemHistory,
};
