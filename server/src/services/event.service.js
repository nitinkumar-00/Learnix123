const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const ApiError = require('../utils/ApiError');
const progressService = require('./progress.service');

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function attachEventRegistrationMeta(events, userId) {
  if (!events.length) return [];
  const eventIds = events.map((e) => e._id);

  const [counts, userRegs] = await Promise.all([
    EventRegistration.aggregate([
      { $match: { event: { $in: eventIds }, status: { $in: ['registered', 'attended'] } } },
      { $group: { _id: '$event', count: { $sum: 1 } } },
    ]),
    EventRegistration.find({ user: userId, event: { $in: eventIds } }).lean(),
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  const userRegMap = new Map(userRegs.map((r) => [r.event.toString(), r]));

  return events.map((ev) => {
    const eid = ev._id.toString();
    const registeredCount = countMap.get(eid) || 0;
    const reg = userRegMap.get(eid);
    const spotsRemaining = ev.capacity ? Math.max(0, ev.capacity - registeredCount) : null;
    return {
      ...ev,
      _id: eid,
      registeredCount,
      spotsRemaining,
      myRegistrationStatus: reg ? reg.status : null,
      isRegistered: Boolean(reg && (reg.status === 'registered' || reg.status === 'attended')),
    };
  });
}

async function listEvents(userId, query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const now = new Date();

  const filter = { isPublished: true };
  if (query.status === 'upcoming') {
    filter.endDate = { $gte: now };
  } else if (query.status === 'past') {
    filter.endDate = { $lt: now };
  }

  if (query.type) filter.type = query.type;
  if (query.mode) filter.mode = query.mode;
  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { organizer: regex }, { tags: regex }];
  }

  const sortOrder = query.status === 'past' ? { startDate: -1 } : { startDate: 1 };

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter),
  ]);

  const enriched = await attachEventRegistrationMeta(events, userId);

  return {
    events: enriched,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getEventById(userId, eventId) {
  const event = await Event.findOne({ _id: eventId, isPublished: true }).lean();
  if (!event) {
    throw ApiError.notFound('Event not found');
  }
  const [enriched] = await attachEventRegistrationMeta([event], userId);
  return enriched;
}

async function registerForEvent(userId, eventId) {
  const event = await Event.findOne({ _id: eventId, isPublished: true });
  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const now = new Date();
  if (now > new Date(event.registrationDeadline)) {
    throw ApiError.badRequest('Registration deadline for this event has passed');
  }

  const existing = await EventRegistration.findOne({ user: userId, event: event._id });
  if (existing && (existing.status === 'registered' || existing.status === 'attended')) {
    throw ApiError.conflict('You are already registered for this event');
  }

  if (event.capacity !== null && event.capacity !== undefined) {
    const activeCount = await EventRegistration.countDocuments({
      event: event._id,
      status: { $in: ['registered', 'attended'] },
    });
    if (activeCount >= event.capacity) {
      throw ApiError.conflict('Event capacity has been reached');
    }
  }

  if (existing) {
    existing.status = 'registered';
    existing.registeredAt = new Date();
    await existing.save();
  } else {
    await EventRegistration.create({
      user: userId,
      event: event._id,
      status: 'registered',
      registeredAt: new Date(),
    });
  }

  await progressService.recordDailyActivity(userId, { minutesActive: 5 });

  return getEventById(userId, eventId);
}

async function cancelEventRegistration(userId, eventId) {
  const reg = await EventRegistration.findOne({ user: userId, event: eventId });
  if (!reg || reg.status === 'cancelled') {
    throw ApiError.notFound('Active registration not found for this event');
  }
  if (reg.status === 'attended') {
    throw ApiError.badRequest('Cannot cancel an event already marked attended');
  }

  reg.status = 'cancelled';
  await reg.save();

  return getEventById(userId, eventId);
}

async function listMyEvents(userId) {
  const regs = await EventRegistration.find({ user: userId })
    .populate('event')
    .sort({ registeredAt: -1 })
    .lean();

  return regs
    .filter((r) => Boolean(r.event))
    .map((r) => ({
      _id: r._id.toString(),
      status: r.status,
      registeredAt: r.registeredAt,
      event: r.event,
    }));
}

module.exports = {
  listEvents,
  getEventById,
  registerForEvent,
  cancelEventRegistration,
  listMyEvents,
};
