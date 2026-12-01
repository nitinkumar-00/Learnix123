const { app, request, registerStudent } = require('./helpers');
const CodingProblem = require('../src/models/CodingProblem');
const Notification = require('../src/models/Notification');
const judge0 = require('../src/config/judge0');
const { getIstDateString } = require('../src/utils/dates');

async function seedSampleProblem(overrides = {}) {
  return CodingProblem.create({
    title: overrides.title || 'Sum of Two Numbers',
    slug: overrides.slug || `sum-two-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    description: 'Read two integers from stdin and print their sum.',
    difficulty: overrides.difficulty || 'Easy',
    topicTags: overrides.topicTags || ['Math', 'Basics'],
    constraints: '1 <= a, b <= 10^9',
    examples: [{ input: '2 3', output: '5', explanation: '2 + 3 = 5' }],
    sampleTestCases: [
      { input: '2 3', expectedOutput: '5' },
      { input: '10 20', expectedOutput: '30' },
    ],
    hiddenTestCases: [
      { input: '-5 5', expectedOutput: '0' },
      { input: '100 200', expectedOutput: '300' },
    ],
    starterCode: {
      javascript: 'const fs = require("fs");',
      python: 'a, b = map(int, input().split())\nprint(a + b)',
      cpp: '#include <iostream>\nusing namespace std;\nint main(){}',
      java: 'public class Main { public static void main(String[] args) {} }',
    },
    scheduledDate: overrides.scheduledDate,
    isPublished: overrides.isPublished !== undefined ? overrides.isPublished : true,
  });
}

describe('Phase 2 – Coding Problems & Submissions API', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /api/v1/problems & /:slug never expose hiddenTestCases and support filtering', async () => {
    const s1 = await registerStudent({ email: 'prob1@learnix.test' });
    await seedSampleProblem({ title: 'Alpha Sum', slug: 'alpha-sum', difficulty: 'Easy', topicTags: ['Arrays'] });
    await seedSampleProblem({ title: 'Beta Graph', slug: 'beta-graph', difficulty: 'Hard', topicTags: ['Graphs'] });

    const listRes = await request(app)
      .get('/api/v1/problems?difficulty=Hard&tag=Graphs')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.problems).toHaveLength(1);
    expect(listRes.body.data.problems[0].slug).toBe('beta-graph');
    expect(listRes.body.data.problems[0].hiddenTestCases).toBeUndefined();

    const detailRes = await request(app)
      .get('/api/v1/problems/alpha-sum')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.problem.hiddenTestCases).toBeUndefined();
    expect(detailRes.body.data.problem.sampleTestCases).toHaveLength(2);
  });

  test('GET /api/v1/problems/daily uses scheduledDate first, else deterministic rotation, plus history', async () => {
    const s1 = await registerStudent({ email: 'daily@learnix.test' });
    const p1 = await seedSampleProblem({ title: 'Fallback Prob', slug: 'fallback-prob' });

    const fallbackRes = await request(app)
      .get('/api/v1/problems/daily')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.data.problem._id).toBe(p1._id.toString());
    expect(fallbackRes.body.data.isExplicitlyScheduled).toBe(false);

    const todayStr = getIstDateString();
    const p2 = await seedSampleProblem({
      title: 'Scheduled Daily',
      slug: 'scheduled-daily',
      scheduledDate: todayStr,
    });

    const scheduledRes = await request(app)
      .get('/api/v1/problems/daily')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(scheduledRes.status).toBe(200);
    expect(scheduledRes.body.data.problem._id).toBe(p2._id.toString());
    expect(scheduledRes.body.data.isExplicitlyScheduled).toBe(true);
    expect(scheduledRes.body.data.problem.hiddenTestCases).toBeUndefined();

    const histRes = await request(app)
      .get('/api/v1/problems/daily/history?days=5')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.history).toHaveLength(5);
    expect(histRes.body.data.history[0].date).toBe(todayStr);
  });

  test('POST /api/v1/submissions/run returns HTTP 503 when Judge0 is not configured', async () => {
    const s1 = await registerStudent({ email: 'unconf@learnix.test' });
    const problem = await seedSampleProblem();

    const res = await request(app)
      .post('/api/v1/submissions/run')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        problemId: problem._id.toString(),
        language: 'python',
        sourceCode: 'print(5)',
      });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/not configured/i);
  });

  test('Submission verdict logic handles trailing whitespace, hidden case redaction, compilation error, progress update & ownership', async () => {
    const s1 = await registerStudent({ email: 'coder1@learnix.test' });
    const s2 = await registerStudent({ email: 'coder2@learnix.test' });
    const todayStr = getIstDateString();
    const problem = await seedSampleProblem({ scheduledDate: todayStr });

    await Notification.create({
      user: s1.user.id,
      type: 'daily_problem',
      title: 'Daily Problem',
      message: 'Solve today problem',
      dedupeKey: `daily_problem:${todayStr}`,
    });

    // Mock Judge0 execution ONLY in automated test
    const execSpy = jest.spyOn(judge0, 'executeCode');

    // 1) Accepted with trailing whitespace & CRLF
    execSpy
      .mockResolvedValueOnce({ statusId: 3, stdout: '5 \r\n', stderr: '', compileOutput: '', timeMs: 12, memoryKb: 1024 })
      .mockResolvedValueOnce({ statusId: 3, stdout: '30\n', stderr: '', compileOutput: '', timeMs: 15, memoryKb: 1024 })
      .mockResolvedValueOnce({ statusId: 3, stdout: '0\n', stderr: '', compileOutput: '', timeMs: 10, memoryKb: 1024 })
      .mockResolvedValueOnce({ statusId: 3, stdout: '300  \n', stderr: '', compileOutput: '', timeMs: 14, memoryKb: 1024 });

    const submitOk = await request(app)
      .post('/api/v1/submissions/submit')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        problemId: problem._id.toString(),
        language: 'python',
        sourceCode: 'a,b=map(int,input().split());print(a+b)',
      });

    expect(submitOk.status).toBe(201);
    expect(submitOk.body.data.submission.status).toBe('Accepted');
    expect(submitOk.body.data.submission.passedCount).toBe(4);
    expect(submitOk.body.data.submission.totalCount).toBe(4);
    expect(submitOk.body.data.submission.isDailyProblem).toBe(true);
    // Hidden test results must be redacted
    const hiddenResults = submitOk.body.data.submission.results.filter((r) => r.isHidden);
    expect(hiddenResults).toHaveLength(2);
    expect(hiddenResults[0].stdout).toBeUndefined();
    expect(hiddenResults[0].expected).toBeUndefined();

    // Daily notification resolved & progress updated
    const notifAfter = await Notification.findOne({ user: s1.user.id });
    expect(notifAfter.isRead).toBe(true);

    const progRes = await request(app)
      .get('/api/v1/progress/overview')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(progRes.body.data.overview.problems.solvedCount).toBe(1);
    expect(progRes.body.data.overview.streaks.currentStreak).toBe(1);

    // 2) Hidden test case failure -> Wrong Answer without leaking expected
    execSpy
      .mockResolvedValueOnce({ statusId: 3, stdout: '5\n', stderr: '', compileOutput: '', timeMs: 10, memoryKb: 1000 })
      .mockResolvedValueOnce({ statusId: 3, stdout: '30\n', stderr: '', compileOutput: '', timeMs: 10, memoryKb: 1000 })
      .mockResolvedValueOnce({ statusId: 3, stdout: '999\n', stderr: '', compileOutput: '', timeMs: 10, memoryKb: 1000 })
      .mockResolvedValueOnce({ statusId: 3, stdout: '300\n', stderr: '', compileOutput: '', timeMs: 10, memoryKb: 1000 });

    const submitFail = await request(app)
      .post('/api/v1/submissions/submit')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        problemId: problem._id.toString(),
        language: 'python',
        sourceCode: 'print(5)',
      });
    expect(submitFail.status).toBe(201);
    expect(submitFail.body.data.submission.status).toBe('Wrong Answer');
    expect(submitFail.body.data.submission.passedCount).toBe(3);
    expect(submitFail.body.data.submission.results[2].passed).toBe(false);
    expect(submitFail.body.data.submission.results[2].expected).toBeUndefined();

    // 3) Compilation Error short-circuits on first call
    execSpy.mockResolvedValueOnce({
      statusId: 6,
      stdout: '',
      stderr: '',
      compileOutput: 'error: expected ;',
      timeMs: 0,
      memoryKb: 0,
    });
    const runCompileErr = await request(app)
      .post('/api/v1/submissions/run')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        problemId: problem._id.toString(),
        language: 'cpp',
        sourceCode: 'int main() { return 0 }',
      });
    expect(runCompileErr.status).toBe(201);
    expect(runCompileErr.body.data.submission.status).toBe('Compilation Error');
    expect(runCompileErr.body.data.submission.results).toHaveLength(1);
    expect(runCompileErr.body.data.submission.results[0].stderr).toContain('expected ;');

    // 4) Ownership isolation: s2 cannot read s1's submission
    const subId = submitOk.body.data.submission._id;
    const forbiddenRes = await request(app)
      .get(`/api/v1/submissions/${subId}`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(forbiddenRes.status).toBe(403);
  });
});
