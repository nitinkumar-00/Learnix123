const Roadmap = require('../models/Roadmap');
const RoadmapProgress = require('../models/RoadmapProgress');
const StudentProfile = require('../models/StudentProfile');
const ApiError = require('../utils/ApiError');
const progressService = require('./progress.service');

function formatRoadmapWithProgress(roadmap, progressDoc) {
  const steps = [...(roadmap.steps || [])].sort((a, b) => a.order - b.order);
  const completedSet = new Set(progressDoc?.completedStepIds || []);
  const formattedSteps = steps.map((s) => ({
    ...s,
    completed: completedSet.has(s.stepId),
  }));

  const totalSteps = formattedSteps.length;
  const completedStepsCount = formattedSteps.filter((s) => s.completed).length;
  const percent = totalSteps > 0 ? Math.round((completedStepsCount / totalSteps) * 100) : 0;

  return {
    _id: roadmap._id.toString(),
    title: roadmap.title,
    slug: roadmap.slug,
    description: roadmap.description,
    overviewNotes: roadmap.overviewNotes || '',
    category: roadmap.category,
    level: roadmap.level,
    estimatedWeeks: roadmap.estimatedWeeks,
    targetRoles: roadmap.targetRoles || [],
    steps: formattedSteps,
    progress: {
      started: Boolean(progressDoc),
      completedStepIds: Array.from(completedSet),
      completedStepsCount,
      totalSteps,
      percent,
      startedAt: progressDoc?.startedAt || null,
      completedAt: progressDoc?.completedAt || null,
      lastActivityAt: progressDoc?.lastActivityAt || null,
    },
  };
}

async function listRoadmaps(userId, query = {}) {
  const filter = { isPublished: true };
  if (query.category) filter.category = query.category;
  if (query.level) filter.level = query.level;
  if (query.search && query.search.trim()) {
    const regex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  const [roadmaps, progressList] = await Promise.all([
    Roadmap.find(filter).sort({ createdAt: 1 }).lean(),
    RoadmapProgress.find({ user: userId }).lean(),
  ]);

  const progressMap = new Map(progressList.map((p) => [p.roadmap.toString(), p]));
  return roadmaps.map((r) => formatRoadmapWithProgress(r, progressMap.get(r._id.toString())));
}

async function getRoadmapBySlug(userId, slug) {
  const roadmap = await Roadmap.findOne({ slug, isPublished: true }).lean();
  if (!roadmap) {
    throw ApiError.notFound('Roadmap not found');
  }
  const progressDoc = await RoadmapProgress.findOne({
    user: userId,
    roadmap: roadmap._id,
  }).lean();

  return formatRoadmapWithProgress(roadmap, progressDoc);
}

async function startRoadmap(userId, slug) {
  const roadmap = await Roadmap.findOne({ slug, isPublished: true }).lean();
  if (!roadmap) {
    throw ApiError.notFound('Roadmap not found');
  }

  let progressDoc = await RoadmapProgress.findOne({
    user: userId,
    roadmap: roadmap._id,
  });

  if (!progressDoc) {
    progressDoc = await RoadmapProgress.create({
      user: userId,
      roadmap: roadmap._id,
      completedStepIds: [],
      startedAt: new Date(),
      lastActivityAt: new Date(),
    });
  }

  return formatRoadmapWithProgress(roadmap, progressDoc.toObject());
}

async function toggleRoadmapStep(userId, slug, stepId, { completed } = {}) {
  const roadmap = await Roadmap.findOne({ slug, isPublished: true }).lean();
  if (!roadmap) {
    throw ApiError.notFound('Roadmap not found');
  }

  const validStepIds = new Set((roadmap.steps || []).map((s) => s.stepId));
  if (!validStepIds.has(stepId)) {
    throw ApiError.notFound('Roadmap step not found');
  }

  let progressDoc = await RoadmapProgress.findOne({
    user: userId,
    roadmap: roadmap._id,
  });

  if (!progressDoc) {
    progressDoc = new RoadmapProgress({
      user: userId,
      roadmap: roadmap._id,
      completedStepIds: [],
      startedAt: new Date(),
      lastActivityAt: new Date(),
    });
  }

  const currentlyCompleted = progressDoc.completedStepIds.includes(stepId);
  const nextState = typeof completed === 'boolean' ? completed : !currentlyCompleted;

  let newlyCompleted = false;
  if (nextState && !currentlyCompleted) {
    progressDoc.completedStepIds.push(stepId);
    newlyCompleted = true;
  } else if (!nextState && currentlyCompleted) {
    progressDoc.completedStepIds = progressDoc.completedStepIds.filter((id) => id !== stepId);
  }

  progressDoc.lastActivityAt = new Date();
  const validDoneCount = progressDoc.completedStepIds.filter((id) => validStepIds.has(id)).length;
  progressDoc.completedAt =
    validStepIds.size > 0 && validDoneCount >= validStepIds.size ? progressDoc.completedAt || new Date() : null;

  await progressDoc.save();

  if (newlyCompleted) {
    await progressService.recordDailyActivity(userId, { stepsCompleted: 1, minutesActive: 15 });
  }
  await progressService.recalculateProgress(userId);

  return formatRoadmapWithProgress(roadmap, progressDoc.toObject());
}

function scoreRoadmapForProfile(roadmap, profile) {
  let score = 0;
  const targetRole = profile?.targetRole || '';
  const currentLevel = profile?.currentLevel || '';
  const userSkills = new Set((profile?.skills || []).map((s) => s.toLowerCase()));

  if (targetRole && (roadmap.targetRoles || []).includes(targetRole)) {
    score += 10;
  } else if (targetRole) {
    const roleWords = targetRole.toLowerCase().split(/[\s/]+/);
    const text = `${roadmap.title} ${roadmap.category} ${roadmap.description}`.toLowerCase();
    if (roleWords.some((w) => w.length > 2 && text.includes(w))) {
      score += 5;
    }
  }

  if (currentLevel && roadmap.level === currentLevel) {
    score += 4;
  }

  const stepTopics = (roadmap.steps || []).flatMap((s) => s.topics || []);
  for (const topic of stepTopics) {
    if (userSkills.has(topic.toLowerCase())) {
      score += 1;
    }
  }

  return score;
}

async function getNextRecommendations(userId) {
  const [profile, roadmaps, progressList] = await Promise.all([
    StudentProfile.findOne({ user: userId }).lean(),
    Roadmap.find({ isPublished: true }).lean(),
    RoadmapProgress.find({ user: userId }).sort({ lastActivityAt: -1 }).lean(),
  ]);

  const preferences = {
    targetRole: profile?.targetRole || '',
    currentLevel: profile?.currentLevel || '',
  };
  const needsOnboarding = !preferences.targetRole || !preferences.currentLevel;

  const progressMap = new Map(progressList.map((p) => [p.roadmap.toString(), p]));
  const formattedRoadmaps = roadmaps.map((r) =>
    formatRoadmapWithProgress(r, progressMap.get(r._id.toString()))
  );

  // Rank roadmaps by personalization score
  const rankedRoadmaps = [...formattedRoadmaps].sort((a, b) => {
    const scoreDiff = scoreRoadmapForProfile(b, profile) - scoreRoadmapForProfile(a, profile);
    if (scoreDiff !== 0) return scoreDiff;
    return a.title.localeCompare(b.title);
  });

  // Find next incomplete step across started roadmaps
  const startedIncomplete = rankedRoadmaps.filter(
    (r) => r.progress.started && r.progress.percent < 100
  );
  // Prefer most recently active started roadmap if tie on role match
  startedIncomplete.sort((a, b) => {
    const roleMatchA =
      preferences.targetRole && a.targetRoles.includes(preferences.targetRole) ? 1 : 0;
    const roleMatchB =
      preferences.targetRole && b.targetRoles.includes(preferences.targetRole) ? 1 : 0;
    if (roleMatchB !== roleMatchA) return roleMatchB - roleMatchA;
    const tA = a.progress.lastActivityAt ? new Date(a.progress.lastActivityAt).getTime() : 0;
    const tB = b.progress.lastActivityAt ? new Date(b.progress.lastActivityAt).getTime() : 0;
    return tB - tA;
  });

  let nextStep = null;
  for (const rm of startedIncomplete) {
    const incomplete = rm.steps.find((s) => !s.completed);
    if (incomplete) {
      nextStep = {
        roadmap: {
          _id: rm._id,
          title: rm.title,
          slug: rm.slug,
          category: rm.category,
          percent: rm.progress.percent,
        },
        step: incomplete,
      };
      break;
    }
  }

  const suggestedRoadmaps = rankedRoadmaps.filter((r) => !r.progress.started).slice(0, 3);

  return {
    needsOnboarding,
    preferences,
    nextStep,
    suggestedRoadmaps,
  };
}

module.exports = {
  listRoadmaps,
  getRoadmapBySlug,
  startRoadmap,
  toggleRoadmapStep,
  getNextRecommendations,
};
