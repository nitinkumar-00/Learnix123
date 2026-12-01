const { app, request, registerStudent } = require('./helpers');
const Event = require('../src/models/Event');
const Notification = require('../src/models/Notification');

describe('Phase 2 – Notes, Events & Notifications APIs', () => {
  test('Notes CRUD, search, filtering, and strict ownership isolation', async () => {
    const s1 = await registerStudent({ email: 'n1@learnix.test' });
    const s2 = await registerStudent({ email: 'n2@learnix.test' });

    const createRes = await request(app)
      .post('/api/v1/notes')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        title: 'Binary Search Tricks',
        content: 'Use mid = left + (right - left) / 2 to avoid integer overflow.',
        subject: 'DSA',
        topic: 'Searching',
        category: 'Revision',
        tags: ['binary-search', 'algorithms'],
        isPinned: true,
      });
    expect(createRes.status).toBe(201);
    const noteId = createRes.body.data.note._id;

    // Search
    const searchRes = await request(app)
      .get('/api/v1/notes?q=overflow&subject=DSA')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.notes).toHaveLength(1);

    // Subjects endpoint
    const subjRes = await request(app)
      .get('/api/v1/notes/subjects')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(subjRes.status).toBe(200);
    expect(subjRes.body.data.subjects[0]).toEqual({ subject: 'DSA', count: 1 });

    // s2 cannot see s1's note in list, nor read/update/delete it
    const s2List = await request(app)
      .get('/api/v1/notes')
      .set('Authorization', `Bearer ${s2.token}`);
    expect(s2List.body.data.notes).toHaveLength(0);

    const s2Get = await request(app)
      .get(`/api/v1/notes/${noteId}`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(s2Get.status).toBe(403);

    const s2Put = await request(app)
      .put(`/api/v1/notes/${noteId}`)
      .set('Authorization', `Bearer ${s2.token}`)
      .send({ title: 'Hacked' });
    expect(s2Put.status).toBe(403);

    const s2Del = await request(app)
      .delete(`/api/v1/notes/${noteId}`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(s2Del.status).toBe(403);

    // s1 updates & deletes
    const updRes = await request(app)
      .put(`/api/v1/notes/${noteId}`)
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ title: 'Binary Search Updated' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.note.title).toBe('Binary Search Updated');

    const delRes = await request(app)
      .delete(`/api/v1/notes/${noteId}`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(delRes.status).toBe(200);
  });

  test('Events enforce capacity, duplicate registration, deadline, cancellation, and history', async () => {
    const s1 = await registerStudent({ email: 'ev1@learnix.test' });
    const s2 = await registerStudent({ email: 'ev2@learnix.test' });

    const now = Date.now();
    const limitedEvent = await Event.create({
      title: 'Campus Hackathon',
      description: '24-hour coding event',
      type: 'Hackathon',
      mode: 'offline',
      venue: 'Main Auditorium',
      startDate: new Date(now + 48 * 3600 * 1000),
      endDate: new Date(now + 72 * 3600 * 1000),
      registrationDeadline: new Date(now + 24 * 3600 * 1000),
      capacity: 1,
      organizer: 'Coding Club',
    });

    const closedEvent = await Event.create({
      title: 'Closed Seminar',
      description: 'Past deadline event',
      type: 'Seminar',
      mode: 'online',
      link: 'https://meet.example.com',
      startDate: new Date(now + 24 * 3600 * 1000),
      endDate: new Date(now + 26 * 3600 * 1000),
      registrationDeadline: new Date(now - 3600 * 1000),
      organizer: 'Placement Cell',
    });

    // Deadline passed -> 400
    const deadRes = await request(app)
      .post(`/api/v1/events/${closedEvent._id}/register`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(deadRes.status).toBe(400);

    // s1 registers -> 201
    const reg1 = await request(app)
      .post(`/api/v1/events/${limitedEvent._id}/register`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(reg1.status).toBe(201);
    expect(reg1.body.data.event.registeredCount).toBe(1);
    expect(reg1.body.data.event.spotsRemaining).toBe(0);

    // Duplicate registration -> 409
    const dupReg = await request(app)
      .post(`/api/v1/events/${limitedEvent._id}/register`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(dupReg.status).toBe(409);

    // s2 blocked by capacity -> 409
    const fullReg = await request(app)
      .post(`/api/v1/events/${limitedEvent._id}/register`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(fullReg.status).toBe(409);

    // s1 cancels -> s2 can now register!
    const cancelRes = await request(app)
      .delete(`/api/v1/events/${limitedEvent._id}/register`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.event.myRegistrationStatus).toBe('cancelled');

    const reg2 = await request(app)
      .post(`/api/v1/events/${limitedEvent._id}/register`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(reg2.status).toBe(201);

    const mineRes = await request(app)
      .get('/api/v1/events/mine')
      .set('Authorization', `Bearer ${s2.token}`);
    expect(mineRes.status).toBe(200);
    expect(mineRes.body.data.registrations).toHaveLength(1);
    expect(mineRes.body.data.registrations[0].status).toBe('registered');
  });

  test('Notifications list, unread-count, mark read/all, delete, and ownership isolation', async () => {
    const s1 = await registerStudent({ email: 'notif1@learnix.test' });
    const s2 = await registerStudent({ email: 'notif2@learnix.test' });

    const n1 = await Notification.create({
      user: s1.user.id,
      type: 'system',
      title: 'Welcome',
      message: 'Welcome to Learnix',
    });
    await Notification.create({
      user: s1.user.id,
      type: 'learning_reminder',
      title: 'Keep your streak',
      message: 'Solve one problem today',
    });

    const countRes = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(countRes.status).toBe(200);
    expect(countRes.body.data.unreadCount).toBe(2);

    // Ownership isolation
    const s2Read = await request(app)
      .put(`/api/v1/notifications/${n1._id}/read`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(s2Read.status).toBe(403);

    const s2Del = await request(app)
      .delete(`/api/v1/notifications/${n1._id}`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(s2Del.status).toBe(403);

    // Mark single read
    const readOne = await request(app)
      .put(`/api/v1/notifications/${n1._id}/read`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(readOne.status).toBe(200);
    expect(readOne.body.data.notification.isRead).toBe(true);

    // Mark all read
    const readAll = await request(app)
      .put('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(readAll.status).toBe(200);

    const afterCount = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(afterCount.body.data.unreadCount).toBe(0);

    const delOne = await request(app)
      .delete(`/api/v1/notifications/${n1._id}`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(delOne.status).toBe(200);
  });
});
