const DsaTopic = require('../models/DsaTopic');
const CodingProblem = require('../models/CodingProblem');
const ApiError = require('../utils/ApiError');
const progressService = require('./progress.service');

function formatTopicWithProgress(topic, progressEntry, problemMap = new Map()) {
  const completedSubIds = new Set(progressEntry?.completedSubtopics || []);
  const subtopics = (topic.subtopics || []).map((sub) => {
    const slugs = sub.practiceProblemSlugs || [];
    const practiceProblems = slugs
      .map((slug) => problemMap.get(slug))
      .filter(Boolean);
    return {
      _id: sub._id.toString(),
      title: sub.title,
      description: sub.description || '',
      content: sub.content || '',
      codeExample: sub.codeExample || '',
      timeComplexity: sub.timeComplexity || '',
      spaceComplexity: sub.spaceComplexity || '',
      practiceProblemSlugs: slugs,
      practiceProblems,
      completed: completedSubIds.has(sub._id.toString()),
    };
  });

  const totalSubtopics = subtopics.length;
  const completedSubtopicsCount = subtopics.filter((s) => s.completed).length;
  const isCompleted = Boolean(progressEntry?.completed);
  const completionPercent =
    totalSubtopics > 0
      ? Math.round((completedSubtopicsCount / totalSubtopics) * 100)
      : isCompleted
        ? 100
        : 0;

  return {
    _id: topic._id.toString(),
    title: topic.title,
    slug: topic.slug,
    description: topic.description,
    content: topic.content || '',
    videoUrl: topic.videoUrl || '',
    order: topic.order,
    difficultyLevel: topic.difficultyLevel,
    resources: topic.resources || [],
    subtopics,
    progress: {
      completed: isCompleted,
      completedAt: progressEntry?.completedAt || null,
      completedSubtopicsCount,
      totalSubtopics,
      completionPercent,
    },
  };
}

async function buildProblemLookup(topics) {
  const slugs = Array.from(
    new Set(
      topics.flatMap((t) =>
        (t.subtopics || []).flatMap((s) => s.practiceProblemSlugs || [])
      )
    )
  );
  if (slugs.length === 0) return new Map();
  const problems = await CodingProblem.find({
    slug: { $in: slugs },
    isPublished: true,
  })
    .select('title slug difficulty topicTags')
    .lean();
  return new Map(
    problems.map((p) => [p.slug, { _id: p._id.toString(), title: p.title, slug: p.slug, difficulty: p.difficulty }])
  );
}

async function listTopics(userId, query = {}) {
  const filter = { isPublished: true };
  if (query.difficultyLevel) {
    filter.difficultyLevel = query.difficultyLevel;
  }
  if (query.search) {
    const regex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [topics, progress] = await Promise.all([
    DsaTopic.find(filter).sort({ order: 1, createdAt: 1 }).lean(),
    progressService.ensureProgress(userId),
  ]);

  const problemMap = await buildProblemLookup(topics);
  const progressMap = new Map(
    (progress.completedDsaTopics || []).map((item) => [item.topic.toString(), item])
  );

  return topics.map((topic) =>
    formatTopicWithProgress(topic, progressMap.get(topic._id.toString()), problemMap)
  );
}

async function getTopicBySlug(userId, slug) {
  const topic = await DsaTopic.findOne({ slug, isPublished: true }).lean();
  if (!topic) {
    throw ApiError.notFound('DSA topic not found');
  }

  const [progress, problemMap] = await Promise.all([
    progressService.ensureProgress(userId),
    buildProblemLookup([topic]),
  ]);
  const progressEntry = (progress.completedDsaTopics || []).find(
    (item) => item.topic.toString() === topic._id.toString()
  );

  return formatTopicWithProgress(topic, progressEntry, problemMap);
}

async function toggleTopicOrSubtopic(userId, slug, { subtopicId, completed } = {}) {
  const topic = await DsaTopic.findOne({ slug, isPublished: true }).lean();
  if (!topic) {
    throw ApiError.notFound('DSA topic not found');
  }

  const progress = await progressService.ensureProgress(userId);
  let entry = progress.completedDsaTopics.find(
    (item) => item.topic.toString() === topic._id.toString()
  );

  if (!entry) {
    progress.completedDsaTopics.push({
      topic: topic._id,
      completedSubtopics: [],
      completed: false,
      completedAt: null,
    });
    entry = progress.completedDsaTopics[progress.completedDsaTopics.length - 1];
  }

  const allSubtopicIds = (topic.subtopics || []).map((s) => s._id.toString());
  let newlyMarkedComplete = false;

  if (subtopicId) {
    if (!allSubtopicIds.includes(subtopicId)) {
      throw ApiError.notFound('Subtopic not found in this DSA topic');
    }
    const currentlyHas = entry.completedSubtopics.includes(subtopicId);
    const nextState = typeof completed === 'boolean' ? completed : !currentlyHas;

    if (nextState && !currentlyHas) {
      entry.completedSubtopics.push(subtopicId);
      newlyMarkedComplete = true;
    } else if (!nextState && currentlyHas) {
      entry.completedSubtopics = entry.completedSubtopics.filter((id) => id !== subtopicId);
    }

    const allDone =
      allSubtopicIds.length > 0 &&
      allSubtopicIds.every((id) => entry.completedSubtopics.includes(id));
    entry.completed = allDone;
    entry.completedAt = allDone ? entry.completedAt || new Date() : null;
  } else {
    const nextState = typeof completed === 'boolean' ? completed : !entry.completed;
    if (nextState) {
      newlyMarkedComplete = !entry.completed;
      entry.completed = true;
      entry.completedAt = entry.completedAt || new Date();
      entry.completedSubtopics = allSubtopicIds;
    } else {
      entry.completed = false;
      entry.completedAt = null;
      entry.completedSubtopics = [];
    }
  }

  await progress.save();

  if (newlyMarkedComplete) {
    await progressService.recordDailyActivity(userId, { minutesActive: 15 });
  }
  await progressService.recalculateProgress(userId);

  return getTopicBySlug(userId, slug);
}

async function getDsaProgressSummary(userId) {
  const topics = await listTopics(userId);
  const totalTopics = topics.length;
  const completedTopics = topics.filter((t) => t.progress.completed).length;
  const totalSubtopics = topics.reduce((sum, t) => sum + t.progress.totalSubtopics, 0);
  const completedSubtopics = topics.reduce((sum, t) => sum + t.progress.completedSubtopicsCount, 0);
  const percent =
    totalSubtopics > 0
      ? Math.round((completedSubtopics / totalSubtopics) * 100)
      : totalTopics > 0
        ? Math.round((completedTopics / totalTopics) * 100)
        : 0;

  return {
    totalTopics,
    completedTopics,
    totalSubtopics,
    completedSubtopics,
    percent,
  };
}

module.exports = {
  listTopics,
  getTopicBySlug,
  toggleTopicOrSubtopic,
  getDsaProgressSummary,
};
