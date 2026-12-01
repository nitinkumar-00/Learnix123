const CodingProblem = require('../models/CodingProblem');
const CodingSubmission = require('../models/CodingSubmission');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const judge0 = require('../config/judge0');
const { getIstDateString } = require('../utils/dates');
const problemService = require('./problem.service');
const progressService = require('./progress.service');

function normalizeOutput(str) {
  return String(str || '')
    .replace(/\r\n/g, '\n')
    .trimEnd();
}

function mapJudge0Status(statusId, outputMatches) {
  if (statusId === 6) return 'Compilation Error';
  if (statusId === 5) return 'Time Limit Exceeded';
  if (statusId >= 7 && statusId <= 12) return 'Runtime Error';
  if (statusId === 13 || statusId === 14) return 'Internal Error';
  if (statusId === 3) {
    return outputMatches ? 'Accepted' : 'Wrong Answer';
  }
  if (statusId === 4) return 'Wrong Answer';
  return 'Internal Error';
}

function redactResultsForClient(results) {
  return (results || []).map((r) => {
    if (r.isHidden) {
      return {
        testIndex: r.testIndex,
        isHidden: true,
        passed: r.passed,
        timeMs: r.timeMs || 0,
        memoryKb: r.memoryKb || 0,
      };
    }
    return {
      testIndex: r.testIndex,
      isHidden: false,
      passed: r.passed,
      stdout: r.stdout ?? '',
      stderr: r.stderr ?? '',
      expected: r.expected ?? '',
      timeMs: r.timeMs || 0,
      memoryKb: r.memoryKb || 0,
    };
  });
}

async function evaluateTestCases({ problem, language, sourceCode, testCases }) {
  const results = [];
  let overallStatus = 'Accepted';
  let passedCount = 0;

  for (let i = 0; i < testCases.length; i += 1) {
    const tc = testCases[i];
    const execRes = await judge0.executeCode({
      sourceCode,
      language,
      stdin: tc.input || '',
      cpuTimeLimit: problem.timeLimitSec || 2,
      memoryLimitMb: problem.memoryLimitMb || 256,
    });

    const isCustom = Boolean(tc.isCustom);
    const actualOut = normalizeOutput(execRes.stdout);
    const expectedOut = isCustom ? actualOut : normalizeOutput(tc.expectedOutput);
    const outputMatches = isCustom ? execRes.statusId === 3 : actualOut === expectedOut;

    const caseStatus = mapJudge0Status(execRes.statusId, outputMatches);
    const passed = caseStatus === 'Accepted';
    if (passed) passedCount += 1;

    if (!passed && overallStatus === 'Accepted') {
      overallStatus = caseStatus;
    }

    const combinedStderr = [execRes.compileOutput, execRes.stderr, execRes.message]
      .filter(Boolean)
      .join('\n')
      .trim();

    if (tc.isHidden) {
      results.push({
        testIndex: i,
        isHidden: true,
        passed,
        timeMs: execRes.timeMs || 0,
        memoryKb: execRes.memoryKb || 0,
      });
    } else {
      results.push({
        testIndex: i,
        isHidden: false,
        passed,
        stdout: execRes.stdout || '',
        stderr: combinedStderr,
        expected: isCustom ? '' : tc.expectedOutput || '',
        timeMs: execRes.timeMs || 0,
        memoryKb: execRes.memoryKb || 0,
      });
    }

    if (caseStatus === 'Compilation Error') {
      break;
    }
  }

  return {
    status: overallStatus,
    results,
    passedCount,
    totalCount: testCases.length,
  };
}

async function runCode(userId, { problemId, language, sourceCode, useCustomInput, customInput }) {
  const problem = await CodingProblem.findOne({ _id: problemId, isPublished: true })
    .select('-hiddenTestCases')
    .lean();

  if (!problem) {
    throw ApiError.notFound('Coding problem not found');
  }

  const testCases = useCustomInput
    ? [{ input: customInput || '', expectedOutput: '', isHidden: false, isCustom: true }]
    : (problem.sampleTestCases || []).map((tc) => ({
        input: tc.input || '',
        expectedOutput: tc.expectedOutput,
        isHidden: false,
      }));

  if (testCases.length === 0) {
    throw ApiError.badRequest('No sample test cases available for this problem');
  }

  const evaluation = await evaluateTestCases({
    problem,
    language,
    sourceCode,
    testCases,
  });

  const submission = await CodingSubmission.create({
    user: userId,
    problem: problem._id,
    language,
    sourceCode,
    mode: 'run',
    status: evaluation.status,
    results: evaluation.results,
    passedCount: evaluation.passedCount,
    totalCount: evaluation.totalCount,
    isDailyProblem: false,
  });

  return submission;
}

async function submitCode(userId, { problemId, language, sourceCode }) {
  const problem = await CodingProblem.findOne({ _id: problemId, isPublished: true })
    .select('+hiddenTestCases')
    .lean();

  if (!problem) {
    throw ApiError.notFound('Coding problem not found');
  }

  const testCases = [
    ...(problem.sampleTestCases || []).map((tc) => ({
      input: tc.input || '',
      expectedOutput: tc.expectedOutput,
      isHidden: false,
    })),
    ...(problem.hiddenTestCases || []).map((tc) => ({
      input: tc.input || '',
      expectedOutput: tc.expectedOutput,
      isHidden: true,
    })),
  ];

  if (testCases.length === 0) {
    throw ApiError.badRequest('No test cases configured for this problem');
  }

  const todayStr = getIstDateString();
  const { problem: dailyProblem } = await problemService.resolveDailyProblemForDate(todayStr);
  const isDailyProblem = Boolean(dailyProblem && dailyProblem._id.toString() === problem._id.toString());

  const evaluation = await evaluateTestCases({
    problem,
    language,
    sourceCode,
    testCases,
  });

  const submission = await CodingSubmission.create({
    user: userId,
    problem: problem._id,
    language,
    sourceCode,
    mode: 'submit',
    status: evaluation.status,
    results: evaluation.results,
    passedCount: evaluation.passedCount,
    totalCount: evaluation.totalCount,
    isDailyProblem,
  });

  await progressService.recalculateProgress(userId);

  if (evaluation.status === 'Accepted' && isDailyProblem) {
    await Notification.updateMany(
      {
        user: userId,
        type: 'daily_problem',
        dedupeKey: `daily_problem:${todayStr}`,
        isRead: false,
      },
      { isRead: true, readAt: new Date() }
    );
  }

  const obj = submission.toObject();
  obj.results = redactResultsForClient(obj.results);
  return obj;
}

async function listMySubmissions(userId, query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const filter = { user: userId };

  if (query.problemId) filter.problem = query.problemId;
  if (query.status) filter.status = query.status;
  if (query.mode) filter.mode = query.mode;

  const [submissions, total] = await Promise.all([
    CodingSubmission.find(filter)
      .populate('problem', 'title slug difficulty')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    CodingSubmission.countDocuments(filter),
  ]);

  const sanitized = submissions.map((s) => ({
    ...s,
    results: redactResultsForClient(s.results),
  }));

  return {
    submissions: sanitized,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getSubmissionById(userId, submissionId) {
  const submission = await CodingSubmission.findById(submissionId)
    .populate('problem', 'title slug difficulty')
    .lean();

  if (!submission) {
    throw ApiError.notFound('Submission not found');
  }

  if (submission.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have access to this submission');
  }

  return {
    ...submission,
    results: redactResultsForClient(submission.results),
  };
}

module.exports = {
  normalizeOutput,
  mapJudge0Status,
  evaluateTestCases,
  runCode,
  submitCode,
  listMySubmissions,
  getSubmissionById,
};
