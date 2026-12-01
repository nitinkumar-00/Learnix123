const StudentProgress = require('../models/StudentProgress');
const CodingProblem = require('../models/CodingProblem');
const CodingSubmission = require('../models/CodingSubmission');
const DsaTopic = require('../models/DsaTopic');
const Roadmap = require('../models/Roadmap');
const RoadmapProgress = require('../models/RoadmapProgress');
const Skill = require('../models/Skill');
const Note = require('../models/Note');
const EventRegistration = require('../models/EventRegistration');
const {
  getIstDateString,
  getDateRangeStrings,
  calculateStreaks,
} = require('../utils/dates');

async function ensureProgress(userId) {
  let progress = await StudentProgress.findOne({ user: userId });
  if (!progress) {
    progress = await StudentProgress.create({ user: userId });
  }
  return progress;
}

function getOrCreateActivityEntry(progress, dateStr) {
  let entry = progress.dailyActivity.find((d) => d.date === dateStr);
  if (!entry) {
    progress.dailyActivity.push({
      date: dateStr,
      problemsSolved: 0,
      submissions: 0,
      notesCreated: 0,
      stepsCompleted: 0,
      minutesActive: 0,
    });
    entry = progress.dailyActivity[progress.dailyActivity.length - 1];
  }
  return entry;
}

function computeActiveDatesSet(dailyActivity) {
  const set = new Set();
  for (const d of dailyActivity || []) {
    const total =
      (d.problemsSolved || 0) +
      (d.submissions || 0) +
      (d.notesCreated || 0) +
      (d.stepsCompleted || 0) +
      (d.minutesActive || 0);
    if (total > 0) {
      set.add(d.date);
    }
  }
  return set;
}

async function recordDailyActivity(userId, increments = {}, dateStr = getIstDateString()) {
  const progress = await ensureProgress(userId);
  const entry = getOrCreateActivityEntry(progress, dateStr);

  entry.problemsSolved += Number(increments.problemsSolved) || 0;
  entry.submissions += Number(increments.submissions) || 0;
  entry.notesCreated += Number(increments.notesCreated) || 0;
  entry.stepsCompleted += Number(increments.stepsCompleted) || 0;
  entry.minutesActive += Number(increments.minutesActive) || 0;

  const activeSet = computeActiveDatesSet(progress.dailyActivity);
  const { currentStreak, longestStreak } = calculateStreaks(activeSet, getIstDateString());
  progress.currentStreak = currentStreak;
  progress.longestStreak = Math.max(progress.longestStreak || 0, longestStreak);

  await progress.save();
  return progress;
}

async function recalculateProgress(userId) {
  const [
    progress,
    submitSubmissions,
    publishedDsaTopics,
    publishedRoadmaps,
    roadmapProgressList,
    allSkills,
    notes,
  ] = await Promise.all([
    ensureProgress(userId),
    CodingSubmission.find({ user: userId, mode: 'submit' })
      .sort({ createdAt: 1 })
      .select('problem status createdAt')
      .lean(),
    DsaTopic.find({ isPublished: true }).select('_id subtopics').lean(),
    Roadmap.find({ isPublished: true }).select('_id steps').lean(),
    RoadmapProgress.find({ user: userId }).lean(),
    Skill.find().select('_id').lean(),
    Note.find({ user: userId }).select('createdAt').lean(),
  ]);

  // Rebuild solvedProblems authoritatively from submit submissions
  const problemStatsMap = new Map();
  const dailySubmissionMap = new Map();
  const dailySolvedMap = new Map();

  for (const sub of submitSubmissions) {
    const pid = sub.problem.toString();
    const dayStr = getIstDateString(sub.createdAt);
    dailySubmissionMap.set(dayStr, (dailySubmissionMap.get(dayStr) || 0) + 1);

    if (!problemStatsMap.has(pid)) {
      problemStatsMap.set(pid, {
        problem: sub.problem,
        attempts: 0,
        firstSolvedAt: null,
      });
    }
    const stat = problemStatsMap.get(pid);
    stat.attempts += 1;
    if (sub.status === 'Accepted' && !stat.firstSolvedAt) {
      stat.firstSolvedAt = sub.createdAt;
      dailySolvedMap.set(dayStr, (dailySolvedMap.get(dayStr) || 0) + 1);
    }
  }

  progress.solvedProblems = Array.from(problemStatsMap.values())
    .filter((s) => s.firstSolvedAt !== null)
    .map((s) => ({
      problem: s.problem,
      firstSolvedAt: s.firstSolvedAt,
      attempts: s.attempts,
    }));

  // Clean DSA progress against valid published topics
  const dsaMap = new Map(publishedDsaTopics.map((t) => [t._id.toString(), t]));
  progress.completedDsaTopics = (progress.completedDsaTopics || []).filter((item) =>
    dsaMap.has(item.topic.toString())
  );

  for (const item of progress.completedDsaTopics) {
    const topic = dsaMap.get(item.topic.toString());
    const validSubIds = new Set((topic.subtopics || []).map((s) => s._id.toString()));
    item.completedSubtopics = (item.completedSubtopics || []).filter((id) => validSubIds.has(id));
    if (validSubIds.size > 0 && item.completedSubtopics.length >= validSubIds.size) {
      item.completed = true;
      item.completedAt = item.completedAt || new Date();
    }
  }

  // Clean skillProgress against valid skills
  const skillIdSet = new Set(allSkills.map((s) => s._id.toString()));
  progress.skillProgress = (progress.skillProgress || []).filter((sp) =>
    skillIdSet.has(sp.skill.toString())
  );

  // Sync authoritative counts on dailyActivity
  const dailyNotesMap = new Map();
  for (const n of notes) {
    const dayStr = getIstDateString(n.createdAt);
    dailyNotesMap.set(dayStr, (dailyNotesMap.get(dayStr) || 0) + 1);
  }

  const allDates = new Set([
    ...progress.dailyActivity.map((d) => d.date),
    ...dailySubmissionMap.keys(),
    ...dailySolvedMap.keys(),
    ...dailyNotesMap.keys(),
  ]);

  const existingDailyMap = new Map(progress.dailyActivity.map((d) => [d.date, d]));
  const mergedDaily = [];
  for (const dateStr of Array.from(allDates).sort()) {
    const prev = existingDailyMap.get(dateStr);
    const submissions = dailySubmissionMap.get(dateStr) || 0;
    const problemsSolved = dailySolvedMap.get(dateStr) || 0;
    const notesCreated = dailyNotesMap.get(dateStr) || 0;
    const stepsCompleted = prev ? prev.stepsCompleted || 0 : 0;
    const minutesActive = prev ? prev.minutesActive || 0 : 0;

    if (submissions + problemsSolved + notesCreated + stepsCompleted + minutesActive > 0) {
      mergedDaily.push({
        date: dateStr,
        submissions,
        problemsSolved,
        notesCreated,
        stepsCompleted,
        minutesActive,
      });
    }
  }
  progress.dailyActivity = mergedDaily;

  const activeSet = computeActiveDatesSet(progress.dailyActivity);
  const { currentStreak, longestStreak } = calculateStreaks(activeSet, getIstDateString());
  progress.currentStreak = currentStreak;
  progress.longestStreak = Math.max(longestStreak, currentStreak);

  // Authoritative XP computation
  const solvedCount = progress.solvedProblems.length;
  const completedDsaCount = progress.completedDsaTopics.filter((t) => t.completed).length;
  const roadmapMap = new Map(publishedRoadmaps.map((r) => [r._id.toString(), r]));
  let completedRoadmapSteps = 0;
  for (const rp of roadmapProgressList) {
    const rm = roadmapMap.get(rp.roadmap.toString());
    if (!rm) continue;
    const validStepIds = new Set((rm.steps || []).map((s) => s.stepId));
    completedRoadmapSteps += (rp.completedStepIds || []).filter((id) => validStepIds.has(id)).length;
  }
  const completedSkillsCount = progress.skillProgress.filter((s) => s.status === 'completed').length;
  progress.totalXp =
    solvedCount * 50 +
    completedDsaCount * 40 +
    completedRoadmapSteps * 25 +
    completedSkillsCount * 30 +
    notes.length * 10;

  await progress.save();
  return progress;
}

async function getOverview(userId) {
  const progress = await recalculateProgress(userId);

  const [
    publishedDsaTopics,
    publishedProblems,
    allSubmissions,
    publishedRoadmaps,
    roadmapProgressList,
    allSkills,
    notesCount,
    registrations,
  ] = await Promise.all([
    DsaTopic.find({ isPublished: true }).select('_id subtopics').lean(),
    CodingProblem.find({ isPublished: true }).select('_id difficulty').lean(),
    CodingSubmission.find({ user: userId, mode: 'submit' }).select('status').lean(),
    Roadmap.find({ isPublished: true }).select('_id steps').lean(),
    RoadmapProgress.find({ user: userId }).lean(),
    Skill.find().select('_id').lean(),
    Note.countDocuments({ user: userId }),
    EventRegistration.find({ user: userId }).select('status').lean(),
  ]);

  // DSA stats
  const totalDsaTopics = publishedDsaTopics.length;
  const totalSubtopics = publishedDsaTopics.reduce((acc, t) => acc + (t.subtopics?.length || 0), 0);
  const dsaProgMap = new Map(progress.completedDsaTopics.map((item) => [item.topic.toString(), item]));
  let completedDsaTopics = 0;
  let completedSubtopics = 0;
  for (const topic of publishedDsaTopics) {
    const prog = dsaProgMap.get(topic._id.toString());
    if (prog) {
      if (prog.completed) completedDsaTopics += 1;
      completedSubtopics += prog.completedSubtopics?.length || 0;
    }
  }
  const dsaPercent =
    totalSubtopics > 0
      ? Math.round((completedSubtopics / totalSubtopics) * 100)
      : totalDsaTopics > 0
        ? Math.round((completedDsaTopics / totalDsaTopics) * 100)
        : 0;

  // Roadmap stats
  const roadmapMap = new Map(publishedRoadmaps.map((r) => [r._id.toString(), r]));
  let startedRoadmaps = 0;
  let completedRoadmaps = 0;
  let totalStepsAcrossStarted = 0;
  let completedStepsAcrossStarted = 0;
  for (const rp of roadmapProgressList) {
    const rm = roadmapMap.get(rp.roadmap.toString());
    if (!rm) continue;
    startedRoadmaps += 1;
    const validSteps = new Set((rm.steps || []).map((s) => s.stepId));
    const done = (rp.completedStepIds || []).filter((id) => validSteps.has(id)).length;
    totalStepsAcrossStarted += validSteps.size;
    completedStepsAcrossStarted += done;
    if (validSteps.size > 0 && done >= validSteps.size) {
      completedRoadmaps += 1;
    }
  }
  const roadmapPercent =
    totalStepsAcrossStarted > 0
      ? Math.round((completedStepsAcrossStarted / totalStepsAcrossStarted) * 100)
      : 0;

  // Skills stats
  const totalSkills = allSkills.length;
  const skillCompleted = progress.skillProgress.filter((s) => s.status === 'completed').length;
  const skillInProgress = progress.skillProgress.filter((s) => s.status === 'in_progress').length;
  const totalSkillPct = progress.skillProgress.reduce((acc, s) => acc + (s.percent || 0), 0);
  const skillsPercent = totalSkills > 0 ? Math.round(totalSkillPct / totalSkills) : 0;

  // Problems stats
  const solvedIds = new Set(progress.solvedProblems.map((sp) => sp.problem.toString()));
  const byDifficulty = {
    Easy: { solved: 0, total: 0 },
    Medium: { solved: 0, total: 0 },
    Hard: { solved: 0, total: 0 },
  };
  for (const prob of publishedProblems) {
    if (byDifficulty[prob.difficulty]) {
      byDifficulty[prob.difficulty].total += 1;
      if (solvedIds.has(prob._id.toString())) {
        byDifficulty[prob.difficulty].solved += 1;
      }
    }
  }
  const acceptedSubmissions = allSubmissions.filter((s) => s.status === 'Accepted').length;

  // Events stats
  const registeredEvents = registrations.filter((r) => r.status === 'registered' || r.status === 'attended').length;
  const attendedEvents = registrations.filter((r) => r.status === 'attended').length;

  // Active days in last 30 days
  const last30 = new Set(getDateRangeStrings(30));
  const activeDaysLast30 = progress.dailyActivity.filter(
    (d) =>
      last30.has(d.date) &&
      d.problemsSolved + d.submissions + d.notesCreated + d.stepsCompleted + d.minutesActive > 0
  ).length;

  return {
    dsa: {
      totalTopics: totalDsaTopics,
      completedTopics: completedDsaTopics,
      totalSubtopics,
      completedSubtopics,
      percent: dsaPercent,
    },
    roadmaps: {
      totalPublished: publishedRoadmaps.length,
      startedCount: startedRoadmaps,
      completedCount: completedRoadmaps,
      totalStepsAcrossStarted,
      completedStepsAcrossStarted,
      percent: roadmapPercent,
    },
    skills: {
      totalSkills,
      completedCount: skillCompleted,
      inProgressCount: skillInProgress,
      percent: skillsPercent,
    },
    problems: {
      totalPublished: publishedProblems.length,
      solvedCount: solvedIds.size,
      totalSubmissions: allSubmissions.length,
      acceptedSubmissions,
      byDifficulty,
    },
    events: {
      registeredCount: registeredEvents,
      attendedCount: attendedEvents,
    },
    notes: {
      totalCount: notesCount,
    },
    streaks: {
      currentStreak: progress.currentStreak,
      longestStreak: progress.longestStreak,
      activeDaysLast30,
    },
    totalXp: progress.totalXp,
  };
}

async function getActivitySeries(userId, range = 'week') {
  const progress = await recalculateProgress(userId);
  const days = range === 'month' ? 30 : 7;
  const dates = getDateRangeStrings(days);
  const dailyMap = new Map(progress.dailyActivity.map((d) => [d.date, d]));

  const series = dates.map((dateStr) => {
    const entry = dailyMap.get(dateStr);
    const problemsSolved = entry?.problemsSolved || 0;
    const submissions = entry?.submissions || 0;
    const notesCreated = entry?.notesCreated || 0;
    const stepsCompleted = entry?.stepsCompleted || 0;
    const minutesActive = entry?.minutesActive || 0;
    return {
      date: dateStr,
      label: dateStr.slice(5),
      problemsSolved,
      submissions,
      notesCreated,
      stepsCompleted,
      minutesActive,
      totalActions: submissions + notesCreated + stepsCompleted,
    };
  });

  return { range: days === 30 ? 'month' : 'week', days, series };
}

async function getPeriodSummary(userId, period = 'weekly') {
  const range = period === 'monthly' ? 'month' : 'week';
  const { series } = await getActivitySeries(userId, range);
  const progress = await ensureProgress(userId);

  const totals = series.reduce(
    (acc, day) => {
      acc.problemsSolved += day.problemsSolved;
      acc.submissions += day.submissions;
      acc.notesCreated += day.notesCreated;
      acc.stepsCompleted += day.stepsCompleted;
      acc.minutesActive += day.minutesActive;
      if (day.totalActions > 0 || day.minutesActive > 0) acc.activeDays += 1;
      return acc;
    },
    {
      problemsSolved: 0,
      submissions: 0,
      notesCreated: 0,
      stepsCompleted: 0,
      minutesActive: 0,
      activeDays: 0,
    }
  );

  return {
    period: period === 'monthly' ? 'monthly' : 'weekly',
    days: series.length,
    ...totals,
    currentStreak: progress.currentStreak,
    longestStreak: progress.longestStreak,
  };
}

module.exports = {
  ensureProgress,
  recordDailyActivity,
  recalculateProgress,
  getOverview,
  getActivitySeries,
  getPeriodSummary,
};
