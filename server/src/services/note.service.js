const Note = require('../models/Note');
const ApiError = require('../utils/ApiError');
const progressService = require('./progress.service');

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listNotes(userId, query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const filter = { user: userId };

  if (query.subject) filter.subject = query.subject;
  if (query.topic) filter.topic = new RegExp(escapeRegex(query.topic.trim()), 'i');
  if (query.category) filter.category = query.category;
  if (query.pinned === 'true') filter.isPinned = true;
  if (query.pinned === 'false') filter.isPinned = false;

  if (query.q && query.q.trim()) {
    const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [
      { title: regex },
      { content: regex },
      { subject: regex },
      { topic: regex },
      { tags: regex },
    ];
  }

  const [notes, total] = await Promise.all([
    Note.find(filter)
      .sort({ isPinned: -1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Note.countDocuments(filter),
  ]);

  return {
    notes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function listSubjects(userId) {
  const grouped = await Note.aggregate([
    { $match: { user: require('mongoose').Types.ObjectId.createFromHexString(userId) } },
    { $group: { _id: '$subject', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  return grouped.map((g) => ({ subject: g._id, count: g.count }));
}

async function createNote(userId, payload) {
  const tags = Array.isArray(payload.tags)
    ? Array.from(new Set(payload.tags.map((t) => t.trim()).filter(Boolean)))
    : [];

  const note = await Note.create({
    user: userId,
    title: payload.title.trim(),
    content: payload.content,
    subject: payload.subject.trim(),
    topic: (payload.topic || '').trim(),
    category: payload.category || 'Lecture',
    tags,
    isPinned: Boolean(payload.isPinned),
  });

  await progressService.recordDailyActivity(userId, { notesCreated: 1, minutesActive: 5 });
  await progressService.recalculateProgress(userId);

  return note;
}

async function getNoteById(userId, noteId) {
  const note = await Note.findById(noteId).lean();
  if (!note) {
    throw ApiError.notFound('Note not found');
  }
  if (note.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have access to this note');
  }
  return note;
}

async function updateNote(userId, noteId, payload) {
  const note = await Note.findById(noteId);
  if (!note) {
    throw ApiError.notFound('Note not found');
  }
  if (note.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have permission to edit this note');
  }

  if (payload.title !== undefined) note.title = payload.title.trim();
  if (payload.content !== undefined) note.content = payload.content;
  if (payload.subject !== undefined) note.subject = payload.subject.trim();
  if (payload.topic !== undefined) note.topic = payload.topic.trim();
  if (payload.category !== undefined) note.category = payload.category;
  if (payload.isPinned !== undefined) note.isPinned = Boolean(payload.isPinned);
  if (payload.tags !== undefined) {
    note.tags = Array.from(new Set(payload.tags.map((t) => t.trim()).filter(Boolean)));
  }

  await note.save();
  return note;
}

async function deleteNote(userId, noteId) {
  const note = await Note.findById(noteId);
  if (!note) {
    throw ApiError.notFound('Note not found');
  }
  if (note.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have permission to delete this note');
  }

  await note.deleteOne();
  await progressService.recalculateProgress(userId);
}

module.exports = {
  listNotes,
  listSubjects,
  createNote,
  getNoteById,
  updateNote,
  deleteNote,
};
