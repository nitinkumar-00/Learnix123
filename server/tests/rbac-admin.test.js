const { app, request, registerStudent, createAdminUser } = require('./helpers');
const EventRegistration = require('../src/models/EventRegistration');
const Note = require('../src/models/Note');

describe('Phase 2 – Admin RBAC & CRUD APIs', () => {
  test('Student is blocked (403) from every admin route', async () => {
    const student = await registerStudent({ email: 'notadmin@learnix.test' });
    const fakeId = '507f1f77bcf86cd799439011';

    const routes = [
      ['get', '/api/v1/admin/stats'],
      ['get', '/api/v1/admin/activity'],
      ['get', '/api/v1/admin/users'],
      ['put', `/api/v1/admin/users/${fakeId}`],
      ['delete', `/api/v1/admin/users/${fakeId}`],
      ['get', '/api/v1/admin/problems'],
      ['post', '/api/v1/admin/problems'],
      ['put', `/api/v1/admin/problems/${fakeId}`],
      ['delete', `/api/v1/admin/problems/${fakeId}`],
      ['get', '/api/v1/admin/dsa'],
      ['post', '/api/v1/admin/dsa'],
      ['get', '/api/v1/admin/roadmaps'],
      ['post', '/api/v1/admin/roadmaps'],
      ['get', '/api/v1/admin/skills'],
      ['post', '/api/v1/admin/skills'],
      ['get', '/api/v1/admin/events'],
      ['post', '/api/v1/admin/events'],
      ['get', `/api/v1/admin/events/${fakeId}/registrations`],
    ];

    for (const [method, url] of routes) {
      const res = await request(app)[method](url).set('Authorization', `Bearer ${student.token}`);
      expect(res.status).toBe(403);
    }
  });

  test('Admin stats, user management (self-protection + cascade delete), problems/events CRUD & registrations cleanup', async () => {
    const admin = await createAdminUser();
    const student = await registerStudent({ email: 'managed@learnix.test' });

    // Create a note for student to test cascade delete
    await request(app)
      .post('/api/v1/notes')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ title: 'Temp', content: 'Content', subject: 'OS' });

    // Self-demote / self-delete blocked
    const selfDemote = await request(app)
      .put(`/api/v1/admin/users/${admin.user._id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'student' });
    expect(selfDemote.status).toBe(400);

    const selfDelete = await request(app)
      .delete(`/api/v1/admin/users/${admin.user._id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(selfDelete.status).toBe(400);

    // Admin creates problem
    const probRes = await request(app)
      .post('/api/v1/admin/problems')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Reverse String',
        description: 'Print reversed input string.',
        difficulty: 'Easy',
        topicTags: ['Strings'],
        sampleTestCases: [{ input: 'abc', expectedOutput: 'cba' }],
        hiddenTestCases: [{ input: 'learnix', expectedOutput: 'xinrael' }],
      });
    expect(probRes.status).toBe(201);
    const probId = probRes.body.data.problem._id;

    // Admin creates event & student registers
    const now = Date.now();
    const evRes = await request(app)
      .post('/api/v1/admin/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Mock Interview Drive',
        description: 'Live 1-on-1 interviews',
        type: 'Workshop',
        mode: 'online',
        link: 'https://example.com',
        organizer: 'Placement Cell',
        startDate: new Date(now + 48 * 3600 * 1000).toISOString(),
        endDate: new Date(now + 52 * 3600 * 1000).toISOString(),
        registrationDeadline: new Date(now + 24 * 3600 * 1000).toISOString(),
      });
    expect(evRes.status).toBe(201);
    const eventId = evRes.body.data.event._id;

    await request(app)
      .post(`/api/v1/events/${eventId}/register`)
      .set('Authorization', `Bearer ${student.token}`);

    const regsRes = await request(app)
      .get(`/api/v1/admin/events/${eventId}/registrations`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(regsRes.status).toBe(200);
    expect(regsRes.body.data.registrations).toHaveLength(1);

    // Delete event cleans up registrations
    const delEv = await request(app)
      .delete(`/api/v1/admin/events/${eventId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delEv.status).toBe(200);
    expect(await EventRegistration.countDocuments({ event: eventId })).toBe(0);

    // Stats & Activity feed
    const statsRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.stats.totalStudents).toBe(1);
    expect(statsRes.body.data.stats.totalProblems).toBe(1);

    const actRes = await request(app)
      .get('/api/v1/admin/activity')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(actRes.status).toBe(200);
    expect(actRes.body.data.activity.length).toBeGreaterThanOrEqual(1);

    // Delete problem & delete user (cascades notes)
    const delProb = await request(app)
      .delete(`/api/v1/admin/problems/${probId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delProb.status).toBe(200);

    const delStudent = await request(app)
      .delete(`/api/v1/admin/users/${student.user.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(delStudent.status).toBe(200);
    expect(await Note.countDocuments({ user: student.user.id })).toBe(0);
  });
});
