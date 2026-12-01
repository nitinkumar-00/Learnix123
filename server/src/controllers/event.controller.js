const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const eventService = require('../services/event.service');

const listEvents = asyncHandler(async (req, res) => {
  const data = await eventService.listEvents(req.user.id, req.query);
  return sendSuccess(res, { data, message: 'Events fetched' });
});

const listMyEvents = asyncHandler(async (req, res) => {
  const registrations = await eventService.listMyEvents(req.user.id);
  return sendSuccess(res, { data: { registrations }, message: 'My events fetched' });
});

const getEventById = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.user.id, req.params.id);
  return sendSuccess(res, { data: { event }, message: 'Event fetched' });
});

const registerForEvent = asyncHandler(async (req, res) => {
  const event = await eventService.registerForEvent(req.user.id, req.params.id);
  return sendSuccess(res, { statusCode: 201, data: { event }, message: 'Registered for event' });
});

const cancelRegistration = asyncHandler(async (req, res) => {
  const event = await eventService.cancelEventRegistration(req.user.id, req.params.id);
  return sendSuccess(res, { data: { event }, message: 'Registration cancelled' });
});

module.exports = {
  listEvents,
  listMyEvents,
  getEventById,
  registerForEvent,
  cancelRegistration,
};
