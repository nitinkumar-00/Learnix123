const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('./auth.service');
const progressService = require('./progress.service');

async function ensureProfile(userId) {
  let profile = await StudentProfile.findOne({ user: userId });
  if (!profile) {
    profile = await StudentProfile.create({ user: userId });
  }
  return profile;
}

async function getProfile(userId) {
  const [user, profile] = await Promise.all([
    User.findById(userId),
    ensureProfile(userId),
  ]);
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  return {
    user: sanitizeUser(user),
    profile,
  };
}

async function updateProfile(userId, payload) {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (payload.email !== undefined) {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existing) {
        throw ApiError.conflict('Email address is already in use');
      }
      user.email = normalizedEmail;
    }
  }

  if (payload.name !== undefined) {
    user.name = payload.name.trim();
  }
  await user.save();

  const profile = await ensureProfile(userId);
  const updatableFields = [
    'phone',
    'college',
    'branch',
    'year',
    'rollNumber',
    'bio',
    'targetRole',
    'currentLevel',
    'education',
    'avatarUrl',
    'pinnedSubjects',
    'customVideoLinks',
  ];

  for (const field of updatableFields) {
    if (payload[field] !== undefined) {
      profile[field] = payload[field];
    }
  }

  if (payload.skills !== undefined) {
    profile.skills = Array.from(
      new Set(payload.skills.map((s) => s.trim()).filter(Boolean))
    );
  }

  if (payload.links !== undefined && typeof payload.links === 'object') {
    profile.links = {
      github: payload.links.github !== undefined ? payload.links.github : profile.links.github,
      linkedin: payload.links.linkedin !== undefined ? payload.links.linkedin : profile.links.linkedin,
      portfolio: payload.links.portfolio !== undefined ? payload.links.portfolio : profile.links.portfolio,
    };
  }

  await profile.save();

  return {
    user: sanitizeUser(user),
    profile,
  };
}

async function getProfileSummary(userId) {
  const [{ user, profile }, overview] = await Promise.all([
    getProfile(userId),
    progressService.getOverview(userId),
  ]);

  return {
    user,
    profile,
    summary: {
      completedDsaTopics: overview.dsa.completedTopics,
      totalDsaTopics: overview.dsa.totalTopics,
      dsaPercent: overview.dsa.percent,
      completedRoadmaps: overview.roadmaps.completedCount,
      startedRoadmaps: overview.roadmaps.startedCount,
      roadmapPercent: overview.roadmaps.percent,
      solvedProblems: overview.problems.solvedCount,
      totalSubmissions: overview.problems.totalSubmissions,
      skillsCompleted: overview.skills.completedCount,
      skillsPercent: overview.skills.percent,
      currentStreak: overview.streaks.currentStreak,
      longestStreak: overview.streaks.longestStreak,
      totalXp: overview.totalXp,
      notesCount: overview.notes.totalCount,
      eventsRegistered: overview.events.registeredCount,
    },
  };
}

module.exports = {
  ensureProfile,
  getProfile,
  updateProfile,
  getProfileSummary,
};
