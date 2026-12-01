const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const noteService = require('../services/note.service');

const listNotes = asyncHandler(async (req, res) => {
  const data = await noteService.listNotes(req.user.id, req.query);
  return sendSuccess(res, { data, message: 'Notes fetched' });
});

const listSubjects = asyncHandler(async (req, res) => {
  const subjects = await noteService.listSubjects(req.user.id);
  return sendSuccess(res, { data: { subjects }, message: 'Subjects fetched' });
});

const createNote = asyncHandler(async (req, res) => {
  const note = await noteService.createNote(req.user.id, req.body);
  return sendSuccess(res, { statusCode: 201, data: { note }, message: 'Note created' });
});

const getNoteById = asyncHandler(async (req, res) => {
  const note = await noteService.getNoteById(req.user.id, req.params.id);
  return sendSuccess(res, { data: { note }, message: 'Note fetched' });
});

const updateNote = asyncHandler(async (req, res) => {
  const note = await noteService.updateNote(req.user.id, req.params.id, req.body);
  return sendSuccess(res, { data: { note }, message: 'Note updated' });
});

const deleteNote = asyncHandler(async (req, res) => {
  await noteService.deleteNote(req.user.id, req.params.id);
  return sendSuccess(res, { message: 'Note deleted' });
});

module.exports = {
  listNotes,
  listSubjects,
  createNote,
  getNoteById,
  updateNote,
  deleteNote,
};
