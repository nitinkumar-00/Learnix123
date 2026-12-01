const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const StudentProgress = require('../models/StudentProgress');
const CodingProblem = require('../models/CodingProblem');
const CodingSubmission = require('../models/CodingSubmission');
const DsaTopic = require('../models/DsaTopic');
const Roadmap = require('../models/Roadmap');
const RoadmapProgress = require('../models/RoadmapProgress');
const Skill = require('../models/Skill');
const Note = require('../models/Note');
const Resume = require('../models/Resume');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { getIstDateString } = require('../utils/dates');
const { deleteStoredPdf } = require('../middleware/upload');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getStats() {
  const todayStr = getIstDateString();
  const startOfIstDay = new Date(`${todayStr}T00:00:00+05:30`);

  const [
    totalStudents,
    totalAdmins,
    activeToday,
    submissionsToday,
    totalProblems,
    totalDsaTopics,
    totalRoadmaps,
    totalSkills,
    totalEvents,
    totalNotes,
    totalResumes,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'admin' }),
    StudentProgress.countDocuments({
      dailyActivity: {
        $elemMatch: {
          date: todayStr,
          $or: [
            { submissions: { $gt: 0 } },
            { notesCreated: { $gt: 0 } },
            { stepsCompleted: { $gt: 0 } },
            { minutesActive: { $gt: 0 } },
          ],
        },
      },
    }),
    CodingSubmission.countDocuments({ createdAt: { $gte: startOfIstDay } }),
    CodingProblem.countDocuments(),
    DsaTopic.countDocuments(),
    Roadmap.countDocuments(),
    Skill.countDocuments(),
    Event.countDocuments(),
    Note.countDocuments(),
    Resume.countDocuments(),
  ]);

  return {
    totalStudents,
    totalAdmins,
    activeToday,
    submissionsToday,
    totalProblems,
    totalDsaTopics,
    totalRoadmaps,
    totalSkills,
    totalEvents,
    totalNotes,
    totalResumes,
  };
}

async function listUsers(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const filter = {};

  if (query.role) filter.role = query.role;
  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;
  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function updateUser(adminId, targetUserId, payload) {
  const user = await User.findById(targetUserId).select('-passwordHash');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (adminId === user._id.toString()) {
    if (payload.role && payload.role !== 'admin') {
      throw ApiError.badRequest('You cannot demote yourself from admin');
    }
    if (payload.isActive === false) {
      throw ApiError.badRequest('You cannot deactivate your own admin account');
    }
  }

  if (payload.role !== undefined) user.role = payload.role;
  if (payload.isActive !== undefined) user.isActive = Boolean(payload.isActive);
  await user.save();

  return user;
}

async function deleteUser(adminId, targetUserId) {
  if (adminId === targetUserId) {
    throw ApiError.badRequest('You cannot delete your own admin account');
  }

  const user = await User.findById(targetUserId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const resumes = await Resume.find({ user: user._id }).lean();
  for (const r of resumes) {
    await deleteStoredPdf(r.storedName);
  }

  await Promise.all([
    StudentProfile.deleteMany({ user: user._id }),
    StudentProgress.deleteMany({ user: user._id }),
    RoadmapProgress.deleteMany({ user: user._id }),
    CodingSubmission.deleteMany({ user: user._id }),
    Note.deleteMany({ user: user._id }),
    ResumeAnalysis.deleteMany({ user: user._id }),
    Resume.deleteMany({ user: user._id }),
    EventRegistration.deleteMany({ user: user._id }),
    Notification.deleteMany({ user: user._id }),
    user.deleteOne(),
  ]);
}

// Problems CRUD
async function listProblemsAdmin(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
  const filter = {};
  if (query.difficulty) filter.difficulty = query.difficulty;
  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { slug: regex }, { topicTags: regex }];
  }

  const [problems, total] = await Promise.all([
    CodingProblem.find(filter)
      .select('+hiddenTestCases')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    CodingProblem.countDocuments(filter),
  ]);

  return {
    problems,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function createProblem(adminId, payload) {
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);
  const data = {
    ...payload,
    slug,
    scheduledDate: payload.scheduledDate ? payload.scheduledDate.trim() : undefined,
    createdBy: adminId,
  };
  return CodingProblem.create(data);
}

async function updateProblem(id, payload) {
  const problem = await CodingProblem.findById(id).select('+hiddenTestCases');
  if (!problem) throw ApiError.notFound('Coding problem not found');

  const nextSlug = payload.slug ? slugify(payload.slug) : problem.slug;
  Object.assign(problem, payload, {
    slug: nextSlug,
    scheduledDate: payload.scheduledDate ? payload.scheduledDate.trim() : undefined,
  });
  await problem.save();
  return problem;
}

async function deleteProblem(id) {
  const problem = await CodingProblem.findById(id);
  if (!problem) throw ApiError.notFound('Coding problem not found');
  await CodingSubmission.deleteMany({ problem: problem._id });
  await problem.deleteOne();
}

// DSA Topics CRUD
async function listDsaAdmin() {
  return DsaTopic.find().sort({ order: 1, createdAt: 1 }).lean();
}

async function createDsa(payload) {
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);
  return DsaTopic.create({ ...payload, slug });
}

async function updateDsa(id, payload) {
  const topic = await DsaTopic.findById(id);
  if (!topic) throw ApiError.notFound('DSA topic not found');
  const nextSlug = payload.slug ? slugify(payload.slug) : topic.slug;
  Object.assign(topic, payload, { slug: nextSlug });
  await topic.save();
  return topic;
}

async function deleteDsa(id) {
  const topic = await DsaTopic.findById(id);
  if (!topic) throw ApiError.notFound('DSA topic not found');
  await topic.deleteOne();
}

// Roadmaps CRUD
async function listRoadmapsAdmin() {
  return Roadmap.find().sort({ createdAt: 1 }).lean();
}

async function createRoadmap(payload) {
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);
  return Roadmap.create({ ...payload, slug });
}

async function updateRoadmap(id, payload) {
  const roadmap = await Roadmap.findById(id);
  if (!roadmap) throw ApiError.notFound('Roadmap not found');
  const nextSlug = payload.slug ? slugify(payload.slug) : roadmap.slug;
  Object.assign(roadmap, payload, { slug: nextSlug });
  await roadmap.save();
  return roadmap;
}

async function deleteRoadmap(id) {
  const roadmap = await Roadmap.findById(id);
  if (!roadmap) throw ApiError.notFound('Roadmap not found');
  await RoadmapProgress.deleteMany({ roadmap: roadmap._id });
  await roadmap.deleteOne();
}

// Skills CRUD
async function listSkillsAdmin() {
  return Skill.find().populate('relatedRoadmap', 'title slug').sort({ category: 1, name: 1 }).lean();
}

async function createSkill(payload) {
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.name);
  return Skill.create({
    ...payload,
    slug,
    relatedRoadmap: payload.relatedRoadmap || null,
  });
}

async function updateSkill(id, payload) {
  const skill = await Skill.findById(id);
  if (!skill) throw ApiError.notFound('Skill not found');
  const nextSlug = payload.slug ? slugify(payload.slug) : skill.slug;
  Object.assign(skill, payload, {
    slug: nextSlug,
    relatedRoadmap: payload.relatedRoadmap || null,
  });
  await skill.save();
  return skill;
}

async function deleteSkill(id) {
  const skill = await Skill.findById(id);
  if (!skill) throw ApiError.notFound('Skill not found');
  await skill.deleteOne();
}

// Events CRUD + Registrations
async function listEventsAdmin() {
  const events = await Event.find().sort({ startDate: -1 }).lean();
  const counts = await EventRegistration.aggregate([
    { $match: { status: { $in: ['registered', 'attended'] } } },
    { $group: { _id: '$event', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return events.map((e) => ({ ...e, registeredCount: countMap.get(e._id.toString()) || 0 }));
}

async function createEvent(adminId, payload) {
  return Event.create({
    ...payload,
    capacity: payload.capacity ? Number(payload.capacity) : null,
    createdBy: adminId,
  });
}

async function updateEvent(id, payload) {
  const event = await Event.findById(id);
  if (!event) throw ApiError.notFound('Event not found');
  Object.assign(event, payload, {
    capacity: payload.capacity ? Number(payload.capacity) : null,
  });
  await event.save();
  return event;
}

async function deleteEvent(id) {
  const event = await Event.findById(id);
  if (!event) throw ApiError.notFound('Event not found');
  await EventRegistration.deleteMany({ event: event._id });
  await event.deleteOne();
}

async function getEventRegistrations(eventId) {
  const event = await Event.findById(eventId).lean();
  if (!event) throw ApiError.notFound('Event not found');

  const registrations = await EventRegistration.find({ event: event._id })
    .populate('user', 'name email isActive')
    .sort({ registeredAt: -1 })
    .lean();

  return { event, registrations };
}

async function getRecentActivity(limit = 25) {
  const safeLimit = Math.min(50, Math.max(5, Number(limit) || 25));

  const [newUsers, recentSubs, recentResumes, recentEventRegs] = await Promise.all([
    User.find({ role: 'student' }).select('name email createdAt').sort({ createdAt: -1 }).limit(10).lean(),
    CodingSubmission.find({ mode: 'submit' })
      .populate('user', 'name email')
      .populate('problem', 'title difficulty')
      .select('status language createdAt')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Resume.find()
      .populate('user', 'name email')
      .select('originalName uploadedAt')
      .sort({ uploadedAt: -1 })
      .limit(10)
      .lean(),
    EventRegistration.find({ status: 'registered' })
      .populate('user', 'name email')
      .populate('event', 'title type')
      .sort({ registeredAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const items = [
    ...newUsers.map((u) => ({
      type: 'user_registered',
      timestamp: u.createdAt,
      actor: u.name,
      email: u.email,
      detail: 'Joined Learnix as a student',
    })),
    ...recentSubs.map((s) => ({
      type: 'submission',
      timestamp: s.createdAt,
      actor: s.user?.name || 'Student',
      email: s.user?.email || '',
      detail: `Submitted ${s.problem?.title || 'Problem'} (${s.language}) — ${s.status}`,
    })),
    ...recentResumes.map((r) => ({
      type: 'resume_upload',
      timestamp: r.uploadedAt,
      actor: r.user?.name || 'Student',
      email: r.user?.email || '',
      detail: `Uploaded resume "${r.originalName}"`,
    })),
    ...recentEventRegs.map((er) => ({
      type: 'event_registration',
      timestamp: er.registeredAt,
      actor: er.user?.name || 'Student',
      email: er.user?.email || '',
      detail: `Registered for ${er.event?.title || 'Event'}`,
    })),
  ];

  items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return items.slice(0, safeLimit);
}

module.exports = {
  getStats,
  listUsers,
  updateUser,
  deleteUser,
  listProblemsAdmin,
  createProblem,
  updateProblem,
  deleteProblem,
  listDsaAdmin,
  createDsa,
  updateDsa,
  deleteDsa,
  listRoadmapsAdmin,
  createRoadmap,
  updateRoadmap,
  deleteRoadmap,
  listSkillsAdmin,
  createSkill,
  updateSkill,
  deleteSkill,
  listEventsAdmin,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations,
  getRecentActivity,
};
