const http = require('http');
const PDFDocument = require('pdfkit');
const { app, request } = require('./helpers');
const { seedDatabase } = require('../src/seed/seed');
const { createOrPromoteAdmin } = require('../src/scripts/createAdmin');
const env = require('../src/config/env');

function createResumePdfBuffer() {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    [
      'Aarav Sharma',
      'aarav.sharma@college.edu | +91 9876543210 | linkedin.com/in/aaravsharma | github.com/aaravsharma',
      'SUMMARY',
      'Final-year B.Tech CSE student passionate about distributed backends and React applications.',
      'EDUCATION',
      'B.Tech Computer Science, State Engineering University (2022 - 2026) CGPA: 8.8',
      'TECHNICAL SKILLS',
      'JavaScript, TypeScript, React, Node.js, Express, MongoDB, SQL, Python, C++, Git, Docker, Data Structures, Algorithms',
      'EXPERIENCE',
      'Backend Engineering Intern - FinTech Labs',
      '• Built REST APIs with Node.js and Express serving 2500+ requests per minute.',
      '• Optimized MongoDB indexes and reduced query latency by 45%.',
      'PROJECTS',
      '• Designed Learnix Student Portal using React, Express, MongoDB, and Tailwind CSS.',
      '• Implemented automated grading pipeline integrating Judge0 with 99% reliability.',
      'CERTIFICATIONS',
      'MongoDB Associate Developer',
    ].forEach((line) => doc.text(line));
    doc.end();
  });
}

describe('Phase 7 – Complete End-to-End Verification Checklist', () => {
  let stubJudge0Server;
  let originalJudge0Url;

  beforeAll(async () => {
    originalJudge0Url = env.judge0.apiUrl;
    // Start a real local HTTP server on 127.0.0.1 simulating Judge0 CE protocol over real HTTP
    stubJudge0Server = http.createServer((req, res) => {
      if (req.method === 'POST' && req.url.startsWith('/submissions')) {
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          const parsed = JSON.parse(body);
          const stdin = Buffer.from(parsed.stdin || '', 'base64').toString('utf8').trim();
          const nums = stdin.split(/\s+/).map(Number);
          // For our two-sum-indices or reverse/sum check: output "0 1" for "4 9\n2 7 11 15", else compute sum/indices
          let out = '';
          if (nums.length >= 4) {
            const n = nums[0];
            const target = nums[1];
            const arr = nums.slice(2, 2 + n);
            const map = new Map();
            for (let i = 0; i < arr.length; i += 1) {
              const need = target - arr[i];
              if (map.has(need)) {
                out = `${map.get(need)} ${i}\n`;
                break;
              }
              map.set(arr[i], i);
            }
          }
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              token: 'stub-tok-1',
              status: { id: 3, description: 'Accepted' },
              stdout: Buffer.from(out, 'utf8').toString('base64'),
              stderr: null,
              compile_output: null,
              time: '0.015',
              memory: 2048,
            })
          );
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise((resolve) => {
      stubJudge0Server.listen(0, '127.0.0.1', resolve);
    });
  });

  afterAll(async () => {
    env.judge0.apiUrl = originalJudge0Url;
    if (stubJudge0Server) {
      await new Promise((resolve) => stubJudge0Server.close(resolve));
    }
  });

  test('Full student & admin verification journey against seeded MongoDB', async () => {
    // Seed real data & create admin
    const seeded = await seedDatabase();
    expect(seeded.problems).toBe(30);
    await createOrPromoteAdmin({
      name: 'Root Admin',
      email: 'rootadmin@learnix.test',
      password: 'RootAdmin123',
    });

    // 1) Register student -> login -> refresh (/auth/me)
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'E2E Student',
      email: 'e2e@learnix.test',
      password: 'StudentPass123',
    });
    expect(reg.status).toBe(201);

    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'e2e@learnix.test',
      password: 'StudentPass123',
    });
    expect(login.status).toBe(200);
    const studentToken = login.body.data.token;
    const studentId = login.body.data.user.id;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('e2e@learnix.test');

    // 2) Complete profile
    const profRes = await request(app)
      .put('/api/v1/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        college: 'NIT Verification',
        branch: 'CSE',
        year: '4th Year',
        targetRole: 'Software Engineer/SDE',
        currentLevel: 'Intermediate',
        skills: ['JavaScript', 'React', 'Node.js'],
        links: { github: 'https://github.com/e2estudent' },
      });
    expect(profRes.status).toBe(200);

    // 3) Mark DSA topic complete
    const dsaToggle = await request(app)
      .post('/api/v1/dsa/arrays/toggle')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ completed: true });
    expect(dsaToggle.status).toBe(200);
    expect(dsaToggle.body.data.topic.progress.completed).toBe(true);

    // 4) Open daily problem -> run code -> submit code -> see submission history
    const dailyRes = await request(app)
      .get('/api/v1/problems/daily')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dailyRes.status).toBe(200);

    // Pick two-sum-indices specifically for Judge0 HTTP execution check
    const twoSumRes = await request(app)
      .get('/api/v1/problems/two-sum-indices')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(twoSumRes.status).toBe(200);
    const twoSumId = twoSumRes.body.data.problem._id;

    // Without Judge0 configured -> 503
    env.judge0.apiUrl = '';
    const runUnconf = await request(app)
      .post('/api/v1/submissions/run')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ problemId: twoSumId, language: 'javascript', sourceCode: 'console.log("0 1")' });
    expect(runUnconf.status).toBe(503);

    // Point Judge0 to real HTTP stub server
    const addr = stubJudge0Server.address();
    env.judge0.apiUrl = `http://127.0.0.1:${addr.port}`;

    const runOk = await request(app)
      .post('/api/v1/submissions/run')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ problemId: twoSumId, language: 'javascript', sourceCode: '// two sum solution' });
    expect(runOk.status).toBe(201);
    expect(runOk.body.data.submission.status).toBe('Accepted');

    const submitOk = await request(app)
      .post('/api/v1/submissions/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ problemId: twoSumId, language: 'javascript', sourceCode: '// two sum solution' });
    expect(submitOk.status).toBe(201);
    expect(submitOk.body.data.submission.status).toBe('Accepted');
    expect(submitOk.body.data.submission.passedCount).toBe(5);

    const historyRes = await request(app)
      .get(`/api/v1/submissions/mine?problemId=${twoSumId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.submissions).toHaveLength(2);

    // 5) Start roadmap & mark steps
    const startRm = await request(app)
      .post('/api/v1/roadmaps/web-development/start')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(startRm.status).toBe(200);

    const stepToggle = await request(app)
      .post('/api/v1/roadmaps/web-development/steps/web-html-css/toggle')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ completed: true });
    expect(stepToggle.status).toBe(200);
    expect(stepToggle.body.data.roadmap.progress.completedStepsCount).toBe(1);

    // 6) Update skill progress
    const skillsList = await request(app)
      .get('/api/v1/skills')
      .set('Authorization', `Bearer ${studentToken}`);
    const firstSkillId = skillsList.body.data.skills[0]._id;
    const skillUpd = await request(app)
      .post(`/api/v1/skills/${firstSkillId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ status: 'completed' });
    expect(skillUpd.status).toBe(200);
    expect(skillUpd.body.data.skill.progress.percent).toBe(100);

    // 7) Upload PDF resume and view/download analysis
    const pdfBuf = await createResumePdfBuffer();
    const resUpload = await request(app)
      .post('/api/v1/resume/upload')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('resume', pdfBuf, { filename: 'e2e-resume.pdf', contentType: 'application/pdf' });
    expect(resUpload.status).toBe(201);

    const resAnalyze = await request(app)
      .post(`/api/v1/resume/analyze/${resUpload.body.data.resume._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(resAnalyze.status).toBe(201);
    const analysisId = resAnalyze.body.data.analysis._id;
    expect(resAnalyze.body.data.analysis.score).toBeGreaterThanOrEqual(75);

    const resDownload = await request(app)
      .get(`/api/v1/resume/analyses/${analysisId}/download?format=pdf`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(resDownload.status).toBe(200);
    expect(resDownload.headers['content-type']).toContain('application/pdf');

    // Clean up uploaded resume file from disk
    await request(app)
      .delete(`/api/v1/resume/${resUpload.body.data.resume._id}`)
      .set('Authorization', `Bearer ${studentToken}`);

    // 8) Create, search, edit, delete notes
    const noteCreate = await request(app)
      .post('/api/v1/notes')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Graph BFS Note',
        content: 'Use queue for shortest path in unweighted graphs.',
        subject: 'DSA',
        category: 'Interview',
      });
    expect(noteCreate.status).toBe(201);
    const noteId = noteCreate.body.data.note._id;

    const noteSearch = await request(app)
      .get('/api/v1/notes?q=unweighted')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(noteSearch.body.data.notes).toHaveLength(1);

    const noteEdit = await request(app)
      .put(`/api/v1/notes/${noteId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Graph BFS Updated' });
    expect(noteEdit.status).toBe(200);

    const noteDel = await request(app)
      .delete(`/api/v1/notes/${noteId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(noteDel.status).toBe(200);

    // 9) Register for event and see in history
    const evList = await request(app)
      .get('/api/v1/events?status=upcoming')
      .set('Authorization', `Bearer ${studentToken}`);
    const eventId = evList.body.data.events[0]._id;

    const evReg = await request(app)
      .post(`/api/v1/events/${eventId}/register`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(evReg.status).toBe(201);

    const evMine = await request(app)
      .get('/api/v1/events/mine')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(evMine.body.data.registrations).toHaveLength(1);

    // 10) Check progress page numbers update
    const progOverview = await request(app)
      .get('/api/v1/progress/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(progOverview.status).toBe(200);
    expect(progOverview.body.data.overview.dsa.completedTopics).toBe(1);
    expect(progOverview.body.data.overview.problems.solvedCount).toBe(1);
    expect(progOverview.body.data.overview.roadmaps.completedStepsAcrossStarted).toBe(1);
    expect(progOverview.body.data.overview.skills.completedCount).toBe(1);
    expect(progOverview.body.data.overview.events.registeredCount).toBe(1);
    expect(progOverview.body.data.overview.streaks.currentStreak).toBe(1);

    // 11) Confirm student receives 403 from admin APIs
    const studentBlocked = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentBlocked.status).toBe(403);

    // 12) Admin login -> trigger notifications -> student views & marks read -> student logs out
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'rootadmin@learnix.test',
      password: 'RootAdmin123',
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.token;

    const jobRun = await request(app)
      .post('/api/v1/admin/jobs/run')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(jobRun.status).toBe(200);

    const notifList = await request(app)
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(notifList.status).toBe(200);
    expect(notifList.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    const markRead = await request(app)
      .put(`/api/v1/notifications/${notifList.body.data.notifications[0]._id}/read`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(markRead.status).toBe(200);

    // Logout invalidates token
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(logoutRes.status).toBe(200);
    const afterLogout = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(afterLogout.status).toBe(401);

    // 13) Admin adds problem -> edits -> deletes, creates event, manages user
    const addProb = await request(app)
      .post('/api/v1/admin/problems')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Admin E2E Problem',
        description: 'Echo input',
        difficulty: 'Easy',
        sampleTestCases: [{ input: 'hi', expectedOutput: 'hi' }],
        hiddenTestCases: [{ input: 'ok', expectedOutput: 'ok' }],
      });
    expect(addProb.status).toBe(201);
    const adminProbId = addProb.body.data.problem._id;

    const editProb = await request(app)
      .put(`/api/v1/admin/problems/${adminProbId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Admin E2E Problem Updated',
        description: 'Echo input updated',
        difficulty: 'Medium',
        sampleTestCases: [{ input: 'hi', expectedOutput: 'hi' }],
      });
    expect(editProb.status).toBe(200);
    expect(editProb.body.data.problem.difficulty).toBe('Medium');

    const delProb = await request(app)
      .delete(`/api/v1/admin/problems/${adminProbId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delProb.status).toBe(200);

    const adminEv = await request(app)
      .post('/api/v1/admin/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Admin Created Placement Drive',
        description: 'Campus interviews',
        type: 'Seminar',
        mode: 'offline',
        venue: 'Auditorium',
        organizer: 'Placement Cell',
        startDate: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
        endDate: new Date(Date.now() + 75 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      });
    expect(adminEv.status).toBe(201);

    const manageUser = await request(app)
      .put(`/api/v1/admin/users/${studentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(manageUser.status).toBe(200);
    expect(manageUser.body.data.user.isActive).toBe(false);
  });
});
