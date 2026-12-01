const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const submissionService = require('../services/submission.service');

const runCode = asyncHandler(async (req, res) => {
  const submission = await submissionService.runCode(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    data: { submission },
    message: `Run finished: ${submission.status}`,
  });
});

const submitCode = asyncHandler(async (req, res) => {
  const submission = await submissionService.submitCode(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    data: { submission },
    message: `Submission verdict: ${submission.status}`,
  });
});

const listMine = asyncHandler(async (req, res) => {
  const data = await submissionService.listMySubmissions(req.user.id, req.query);
  return sendSuccess(res, { data, message: 'Submissions fetched' });
});

const getById = asyncHandler(async (req, res) => {
  const submission = await submissionService.getSubmissionById(req.user.id, req.params.id);
  return sendSuccess(res, { data: { submission }, message: 'Submission fetched' });
});

module.exports = {
  runCode,
  submitCode,
  listMine,
  getById,
};
