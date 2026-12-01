const axios = require('axios');
const env = require('./env');
const ApiError = require('../utils/ApiError');

const LANGUAGE_MAP = {
  cpp: { id: 54, label: 'C++ (GCC 9.2.0)' },
  java: { id: 62, label: 'Java (OpenJDK 13.0.1)' },
  python: { id: 71, label: 'Python (3.8.1)' },
  javascript: { id: 63, label: 'JavaScript (Node.js 12.14.0)' },
};

function encodeBase64(str) {
  return Buffer.from(str || '', 'utf8').toString('base64');
}

function decodeBase64(str) {
  if (!str) return '';
  return Buffer.from(str, 'base64').toString('utf8');
}

function isJudge0Configured() {
  if (!env.judge0.apiUrl) return false;
  if (env.judge0.apiUrl.includes('rapidapi') && (!env.judge0.apiKey || !env.judge0.apiHost)) {
    return false;
  }
  return true;
}

function buildHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (env.judge0.apiKey && env.judge0.apiHost) {
    headers['X-RapidAPI-Key'] = env.judge0.apiKey;
    headers['X-RapidAPI-Host'] = env.judge0.apiHost;
  } else if (env.judge0.apiKey) {
    headers['X-Auth-Token'] = env.judge0.apiKey;
  }
  return headers;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function executeCode({ sourceCode, language, stdin = '', cpuTimeLimit = 2, memoryLimitMb = 256 }) {
  const langConfig = LANGUAGE_MAP[language];
  if (!langConfig) {
    throw new ApiError(400, `Unsupported language: ${language}`);
  }

  if (!isJudge0Configured()) {
    throw new ApiError(
      503,
      'Code execution service is not configured. Configure JUDGE0_API_URL (and RapidAPI keys if using RapidAPI) on the server.'
    );
  }

  const headers = buildHeaders();
  const payload = {
    language_id: langConfig.id,
    source_code: encodeBase64(sourceCode),
    stdin: encodeBase64(stdin),
    cpu_time_limit: Math.min(Math.max(Number(cpuTimeLimit) || 2, 1), 15),
    memory_limit: Math.min(Math.max((Number(memoryLimitMb) || 256) * 1024, 32768), 512000),
  };

  let submission;
  try {
    const createRes = await axios.post(
      `${env.judge0.apiUrl}/submissions?base64_encoded=true&wait=true`,
      payload,
      { headers, timeout: 15000 }
    );
    submission = createRes.data;

    if (submission && submission.token && (!submission.status || submission.status.id <= 2)) {
      for (let attempt = 0; attempt < 15; attempt += 1) {
        await sleep(700);
        const pollRes = await axios.get(
          `${env.judge0.apiUrl}/submissions/${submission.token}?base64_encoded=true`,
          { headers, timeout: 10000 }
        );
        submission = pollRes.data;
        if (submission && submission.status && submission.status.id > 2) {
          break;
        }
      }
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const statusCode = err.response?.status;
    if (statusCode === 401 || statusCode === 403 || statusCode === 429) {
      throw new ApiError(503, 'Code execution service rejected credentials or rate limit.');
    }
    throw new ApiError(503, 'Code execution service is unreachable. Please verify Judge0 is running.');
  }

  if (!submission || !submission.status) {
    throw new ApiError(503, 'Code execution service returned an invalid response.');
  }

  return {
    statusId: submission.status.id,
    statusDescription: submission.status.description,
    stdout: decodeBase64(submission.stdout),
    stderr: decodeBase64(submission.stderr),
    compileOutput: decodeBase64(submission.compile_output),
    message: decodeBase64(submission.message),
    timeMs: submission.time ? Math.round(Number(submission.time) * 1000) : 0,
    memoryKb: submission.memory ? Number(submission.memory) : 0,
  };
}

module.exports = {
  LANGUAGE_MAP,
  isJudge0Configured,
  executeCode,
};
