const { app, request, registerStudent, createAdminUser } = require('./helpers');
const CodingProblem = require('../src/models/CodingProblem');
const Event = require('../src/models/Event');
const EventRegistration = require('../src/models/EventRegistration');
const Roadmap = require('../src/models/Roadmap');
const RoadmapProgress = require('../src/models/RoadmapProgress');
const Notification = require('../src/models/Notification');
const progressService = require('../src/services/progress.service');
const { runAllNotificationJobs } = require('../src/jobs/dailyNotifications.job');
const { getIstDateString, shiftDateString } = require('../src/utils/dates');

describe('Phase 6 – Notifications Scheduler & Progress Aggregation', () => {
  test('Daily jobs create idempotent notifications for daily problem, inactive learning reminder, event alerts, and stale roadmap', async () => {
    const admin = await createAdminUser();
    const activeStudent = await registerStudent({ email: 'active@learnix.test' });
    const idleStudent = await registerStudent({ email: 'idle@learnix.test' });

    await CodingProblem.create({
      title: 'Two Sum',
      slug: 'two-sum-job',
      description: 'Find indices',
      difficulty: 'Easy',
      sampleTestCases: [{ input: '1', expectedOutput: '1' }],
    });

    const now = new Date();
    const soonEvent = await Event.create({
      title: 'Hackathon Tomorrow',
      description: 'Starts in 24h',
      type: 'Hackathon',
      mode: 'online',
      organizer: 'Club',
      startDate: new Date(now.getTime() + 24 * 3600 * 1000),
      endDate: new Date(now.getTime() + 48 * 3600 * 1000),
      registrationDeadline: new Date(now.getTime() + 12 * 3600 * 1000),
    });

    await EventRegistration.create({
      user: activeStudent.user.id,
      event: soonEvent._id,
      status: 'registered',
    });

    const roadmap = await Roadmap.create({
      title: 'DSA Roadmap',
      slug: 'dsa-job-rm',
      description: 'DSA',
      category: 'DSA',
      steps: [{ stepId: 's1', order: 1, title: 'Step 1', description: 'Intro' }],
    });

    await RoadmapProgress.create({
      user: idleStudent.user.id,
      roadmap: roadmap._id,
      completedStepIds: [],
      lastActivityAt: new Date(now.getTime() - 4 * 24 * 3600 * 1000),
    });

    // Give activeStudent activity today so learning reminder skips them
    const todayStr = getIstDateString(now);
    const yesterdayStr = shiftDateString(todayStr, -1);
    await progressService.recordDailyActivity(activeStudent.user.id, { notesCreated: 1 }, todayStr);
    // Give idleStudent yesterday activity (streak 1) but NO activity today
    await progressService.recordDailyActivity(idleStudent.user.id, { notesCreated: 1 }, yesterdayStr);

    // Student cannot trigger admin jobs endpoint
    const forbidden = await request(app)
      .post('/api/v1/admin/jobs/run')
      .set('Authorization', `Bearer ${activeStudent.token}`);
    expect(forbidden.status).toBe(403);

    // Admin triggers jobs via HTTP
    const run1 = await request(app)
      .post('/api/v1/admin/jobs/run')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(run1.status).toBe(200);
    expect(run1.body.data.summary.dailyProblemCreated).toBe(2);
    expect(run1.body.data.summary.learningRemindersCreated).toBe(1);
    expect(run1.body.data.summary.eventAlertsCreated).toBe(2); // 1 registered reminder + 1 suggestion for idle
    expect(run1.body.data.summary.roadmapRemindersCreated).toBe(1);

    // Re-running on same day is strictly idempotent (0 new duplicates)
    const run2 = await runAllNotificationJobs(now);
    expect(run2.dailyProblemCreated).toBe(0);
    expect(run2.learningRemindersCreated).toBe(0);
    expect(run2.eventAlertsCreated).toBe(0);
    expect(run2.roadmapRemindersCreated).toBe(0);

    const idleNotifs = await Notification.find({ user: idleStudent.user.id }).lean();
    const types = idleNotifs.map((n) => n.type);
    expect(types).toContain('daily_problem');
    expect(types).toContain('learning_reminder');
    expect(types).toContain('event');
    expect(types).toContain('roadmap');
  });

  test('Progress activity series and weekly/monthly summaries compute contiguous series accurately', async () => {
    const student = await registerStudent({ email: 'prog@learnix.test' });

    await request(app)
      .post('/api/v1/notes')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ title: 'Note 1', content: 'Content', subject: 'DBMS' });

    const weekRes = await request(app)
      .get('/api/v1/progress/activity?range=week')
      .set('Authorization', `Bearer ${student.token}`);
    expect(weekRes.status).toBe(200);
    expect(weekRes.body.data.series).toHaveLength(7);
    expect(weekRes.body.data.series[6].notesCreated).toBe(1);

    const monthRes = await request(app)
      .get('/api/v1/progress/summary/monthly')
      .set('Authorization', `Bearer ${student.token}`);
    expect(monthRes.status).toBe(200);
    expect(monthRes.body.data.summary.notesCreated).toBe(1);
    expect(monthRes.body.data.summary.activeDays).toBe(1);
  });
});
