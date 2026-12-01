const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const adminService = require('../services/admin.service');
const { runAllNotificationJobs } = require('../jobs/dailyNotifications.job');

const getStats = asyncHandler(async (_req, res) => {
  const stats = await adminService.getStats();
  return sendSuccess(res, { data: { stats }, message: 'Admin stats fetched' });
});

const listUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listUsers(req.query);
  return sendSuccess(res, { data, message: 'Users fetched' });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUser(req.user.id, req.params.id, req.body);
  return sendSuccess(res, { data: { user }, message: 'User updated' });
});

const deleteUser = asyncHandler(async (req, res) => {
  await adminService.deleteUser(req.user.id, req.params.id);
  return sendSuccess(res, { message: 'User and related data deleted' });
});

const listProblems = asyncHandler(async (req, res) => {
  const data = await adminService.listProblemsAdmin(req.query);
  return sendSuccess(res, { data, message: 'Problems fetched' });
});

const createProblem = asyncHandler(async (req, res) => {
  const problem = await adminService.createProblem(req.user.id, req.body);
  return sendSuccess(res, { statusCode: 201, data: { problem }, message: 'Problem created' });
});

const updateProblem = asyncHandler(async (req, res) => {
  const problem = await adminService.updateProblem(req.params.id, req.body);
  return sendSuccess(res, { data: { problem }, message: 'Problem updated' });
});

const deleteProblem = asyncHandler(async (req, res) => {
  await adminService.deleteProblem(req.params.id);
  return sendSuccess(res, { message: 'Problem deleted' });
});

const listDsa = asyncHandler(async (_req, res) => {
  const topics = await adminService.listDsaAdmin();
  return sendSuccess(res, { data: { topics }, message: 'DSA topics fetched' });
});

const createDsa = asyncHandler(async (req, res) => {
  const topic = await adminService.createDsa(req.body);
  return sendSuccess(res, { statusCode: 201, data: { topic }, message: 'DSA topic created' });
});

const updateDsa = asyncHandler(async (req, res) => {
  const topic = await adminService.updateDsa(req.params.id, req.body);
  return sendSuccess(res, { data: { topic }, message: 'DSA topic updated' });
});

const deleteDsa = asyncHandler(async (req, res) => {
  await adminService.deleteDsa(req.params.id);
  return sendSuccess(res, { message: 'DSA topic deleted' });
});

const listRoadmaps = asyncHandler(async (_req, res) => {
  const roadmaps = await adminService.listRoadmapsAdmin();
  return sendSuccess(res, { data: { roadmaps }, message: 'Roadmaps fetched' });
});

const createRoadmap = asyncHandler(async (req, res) => {
  const roadmap = await adminService.createRoadmap(req.body);
  return sendSuccess(res, { statusCode: 201, data: { roadmap }, message: 'Roadmap created' });
});

const updateRoadmap = asyncHandler(async (req, res) => {
  const roadmap = await adminService.updateRoadmap(req.params.id, req.body);
  return sendSuccess(res, { data: { roadmap }, message: 'Roadmap updated' });
});

const deleteRoadmap = asyncHandler(async (req, res) => {
  await adminService.deleteRoadmap(req.params.id);
  return sendSuccess(res, { message: 'Roadmap deleted' });
});

const listSkills = asyncHandler(async (_req, res) => {
  const skills = await adminService.listSkillsAdmin();
  return sendSuccess(res, { data: { skills }, message: 'Skills fetched' });
});

const createSkill = asyncHandler(async (req, res) => {
  const skill = await adminService.createSkill(req.body);
  return sendSuccess(res, { statusCode: 201, data: { skill }, message: 'Skill created' });
});

const updateSkill = asyncHandler(async (req, res) => {
  const skill = await adminService.updateSkill(req.params.id, req.body);
  return sendSuccess(res, { data: { skill }, message: 'Skill updated' });
});

const deleteSkill = asyncHandler(async (req, res) => {
  await adminService.deleteSkill(req.params.id);
  return sendSuccess(res, { message: 'Skill deleted' });
});

const listEvents = asyncHandler(async (_req, res) => {
  const events = await adminService.listEventsAdmin();
  return sendSuccess(res, { data: { events }, message: 'Events fetched' });
});

const createEvent = asyncHandler(async (req, res) => {
  const event = await adminService.createEvent(req.user.id, req.body);
  return sendSuccess(res, { statusCode: 201, data: { event }, message: 'Event created' });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = await adminService.updateEvent(req.params.id, req.body);
  return sendSuccess(res, { data: { event }, message: 'Event updated' });
});

const deleteEvent = asyncHandler(async (req, res) => {
  await adminService.deleteEvent(req.params.id);
  return sendSuccess(res, { message: 'Event deleted' });
});

const getEventRegistrations = asyncHandler(async (req, res) => {
  const data = await adminService.getEventRegistrations(req.params.id);
  return sendSuccess(res, { data, message: 'Event registrations fetched' });
});

const getActivity = asyncHandler(async (req, res) => {
  const activity = await adminService.getRecentActivity(req.query.limit);
  return sendSuccess(res, { data: { activity }, message: 'Recent activity fetched' });
});

const runNotificationJobs = asyncHandler(async (_req, res) => {
  const summary = await runAllNotificationJobs();
  return sendSuccess(res, { data: { summary }, message: 'Notification jobs executed' });
});

module.exports = {
  getStats,
  listUsers,
  updateUser,
  deleteUser,
  listProblems,
  createProblem,
  updateProblem,
  deleteProblem,
  listDsa,
  createDsa,
  updateDsa,
  deleteDsa,
  listRoadmaps,
  createRoadmap,
  updateRoadmap,
  deleteRoadmap,
  listSkills,
  createSkill,
  updateSkill,
  deleteSkill,
  listEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations,
  getActivity,
  runNotificationJobs,
};
