const Skill = require('../models/Skill');
const StudentProfile = require('../models/StudentProfile');
const RoadmapProgress = require('../models/RoadmapProgress');
const Roadmap = require('../models/Roadmap');
const ApiError = require('../utils/ApiError');
const progressService = require('./progress.service');

function formatSkill(skill, userEntry) {
  return {
    ...skill,
    _id: skill._id.toString(),
    progress: {
      status: userEntry?.status || 'not_started',
      percent: userEntry?.percent ?? 0,
      updatedAt: userEntry?.updatedAt || null,
    },
  };
}

async function listSkills(userId, query = {}) {
  const filter = {};
  if (query.category) filter.category = query.category;
  if (query.search && query.search.trim()) {
    const regex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const [skills, progress] = await Promise.all([
    Skill.find(filter)
      .populate('relatedRoadmap', 'title slug')
      .sort({ category: 1, name: 1 })
      .lean(),
    progressService.ensureProgress(userId),
  ]);

  const progressMap = new Map(
    (progress.skillProgress || []).map((sp) => [sp.skill.toString(), sp])
  );

  const formatted = skills.map((s) => formatSkill(s, progressMap.get(s._id.toString())));
  const grouped = {};
  for (const s of formatted) {
    if (!grouped[s.category]) grouped[s.category] = [];
    grouped[s.category].push(s);
  }

  return {
    skills: formatted,
    grouped,
    categories: Skill.SKILL_CATEGORIES,
  };
}

async function updateSkillProgress(userId, skillId, { status, percent }) {
  const skill = await Skill.findById(skillId).populate('relatedRoadmap', 'title slug').lean();
  if (!skill) {
    throw ApiError.notFound('Skill not found');
  }

  const progress = await progressService.ensureProgress(userId);
  let entry = progress.skillProgress.find((sp) => sp.skill.toString() === skill._id.toString());
  if (!entry) {
    progress.skillProgress.push({
      skill: skill._id,
      status: 'not_started',
      percent: 0,
      updatedAt: new Date(),
    });
    entry = progress.skillProgress[progress.skillProgress.length - 1];
  }

  let nextStatus = status ?? entry.status;
  let nextPercent = percent !== undefined ? Number(percent) : entry.percent;

  if (status === 'completed' && percent === undefined) {
    nextPercent = 100;
  } else if (status === 'not_started' && percent === undefined) {
    nextPercent = 0;
  } else if (status === 'in_progress' && (percent === undefined || nextPercent === 0)) {
    nextPercent = Math.max(25, entry.percent || 25);
  }

  if (percent !== undefined) {
    if (nextPercent === 100) nextStatus = 'completed';
    else if (nextPercent === 0) nextStatus = 'not_started';
    else if (status === undefined || status === 'not_started') nextStatus = 'in_progress';
  }

  entry.status = nextStatus;
  entry.percent = nextPercent;
  entry.updatedAt = new Date();

  await progress.save();
  if (nextPercent > 0) {
    await progressService.recordDailyActivity(userId, { minutesActive: 10 });
  }
  await progressService.recalculateProgress(userId);

  return formatSkill(skill, entry.toObject ? entry.toObject() : entry);
}

async function getSkillRecommendations(userId) {
  const [skills, progress, profile, roadmapProgressList, roadmaps] = await Promise.all([
    Skill.find().populate('relatedRoadmap', 'title slug').lean(),
    progressService.ensureProgress(userId),
    StudentProfile.findOne({ user: userId }).lean(),
    RoadmapProgress.find({ user: userId }).lean(),
    Roadmap.find({ isPublished: true }).lean(),
  ]);

  const progressMap = new Map(
    (progress.skillProgress || []).map((sp) => [sp.skill.toString(), sp])
  );
  const profileSkills = new Set((profile?.skills || []).map((s) => s.toLowerCase()));
  const targetRole = (profile?.targetRole || '').toLowerCase();

  const roadmapMap = new Map(roadmaps.map((r) => [r._id.toString(), r]));
  const unfinishedRoadmapIds = new Set();
  const unfinishedTopics = new Set();

  for (const rp of roadmapProgressList) {
    const rm = roadmapMap.get(rp.roadmap.toString());
    if (!rm || rp.completedAt) continue;
    unfinishedRoadmapIds.add(rm._id.toString());
    for (const step of rm.steps || []) {
      for (const topic of step.topics || []) {
        unfinishedTopics.add(topic.toLowerCase());
      }
    }
  }

  const candidates = skills
    .map((skill) => {
      const userProg = progressMap.get(skill._id.toString());
      if (userProg?.status === 'completed') return null;

      let relevance = 0;
      const reasons = [];

      if (skill.relatedRoadmap && unfinishedRoadmapIds.has(skill.relatedRoadmap._id.toString())) {
        relevance += 6;
        reasons.push(`Supports your ${skill.relatedRoadmap.title} roadmap`);
      }

      const lowerName = skill.name.toLowerCase();
      if (profileSkills.has(lowerName) || Array.from(profileSkills).some((ps) => lowerName.includes(ps))) {
        relevance += 4;
        reasons.push('Matches your profile skills');
      }

      if (Array.from(unfinishedTopics).some((t) => lowerName.includes(t) || t.includes(lowerName))) {
        relevance += 4;
        reasons.push('Aligned with upcoming roadmap topics');
      }

      if (targetRole.includes('web') && skill.category === 'Web Development') {
        relevance += 3;
        reasons.push('Recommended for Web Developer path');
      } else if (targetRole.includes('data') && (skill.category === 'Databases' || skill.category === 'Programming')) {
        relevance += 3;
        reasons.push('Recommended for Data/Backend path');
      } else if (targetRole.includes('sde') && (skill.category === 'CS Fundamentals' || skill.category === 'Placement Preparation')) {
        relevance += 3;
        reasons.push('Recommended for Software Engineer path');
      }

      if (skill.category === 'Placement Preparation' || skill.category === 'Aptitude') {
        relevance += 1;
      }

      return {
        ...formatSkill(skill, userProg),
        relevance,
        reason: reasons[0] || `Builds core readiness in ${skill.category}`,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.relevance - a.relevance || a.name.localeCompare(b.name))
    .slice(0, 6);

  return candidates;
}

module.exports = {
  listSkills,
  updateSkillProgress,
  getSkillRecommendations,
};
