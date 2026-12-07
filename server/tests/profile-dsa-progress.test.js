const { app, request, registerStudent } = require('./helpers');
const DsaTopic = require('../src/models/DsaTopic');
const VideoCourse = require('../src/models/VideoCourse');

describe('Phase 2 – Profile, DSA & Progress APIs', () => {
  test('GET & PUT /api/v1/profile updates profile fields and checks email uniqueness', async () => {
    const s1 = await registerStudent({ email: 's1@learnix.test', name: 'Student One' });
    await registerStudent({ email: 's2@learnix.test', name: 'Student Two' });

    const getRes = await request(app)
      .get('/api/v1/profile')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.user.email).toBe('s1@learnix.test');

    const conflictRes = await request(app)
      .put('/api/v1/profile')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ email: 's2@learnix.test' });
    expect(conflictRes.status).toBe(409);

    const invalidUrl = await request(app)
      .put('/api/v1/profile')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ links: { github: 'not-a-url' } });
    expect(invalidUrl.status).toBe(422);

    const updRes = await request(app)
      .put('/api/v1/profile')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        name: 'Student One Updated',
        college: 'NIT Test',
        branch: 'CSE',
        year: '4th Year',
        targetRole: 'Software Engineer/SDE',
        currentLevel: 'Intermediate',
        skills: ['C++', 'React', 'C++'],
        education: [
          {
            degree: 'B.Tech CSE',
            institution: 'NIT Test',
            startYear: 2022,
            endYear: 2026,
            grade: '8.7 CGPA',
          },
        ],
        links: { github: 'https://github.com/studentone' },
      });

    expect(updRes.status).toBe(200);
    expect(updRes.body.data.user.name).toBe('Student One Updated');
    expect(updRes.body.data.profile.skills).toEqual(['C++', 'React']);
    expect(updRes.body.data.profile.targetRole).toBe('Software Engineer/SDE');

    const summaryRes = await request(app)
      .get('/api/v1/profile/summary')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.summary.totalXp).toBe(0);
  });

  test('DSA topics list, subtopic toggle, full topic completion, and progress summary work accurately', async () => {
    const s1 = await registerStudent({ email: 'dsa@learnix.test' });
    const topic = await DsaTopic.create({
      title: 'Arrays',
      slug: 'arrays',
      description: 'Contiguous memory structures and two-pointer patterns',
      order: 1,
      difficultyLevel: 'Beginner',
      subtopics: [
        { title: 'Prefix Sums', description: 'Range queries' },
        { title: 'Two Pointers', description: 'Sorted pair sum' },
      ],
      resources: [{ title: 'GFG Arrays', url: 'https://www.geeksforgeeks.org/array-data-structure/', type: 'article' }],
    });

    const listRes = await request(app)
      .get('/api/v1/dsa')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.topics).toHaveLength(1);
    expect(listRes.body.data.topics[0].progress.completionPercent).toBe(0);

    const sub1Id = topic.subtopics[0]._id.toString();
    const toggle1 = await request(app)
      .post('/api/v1/dsa/arrays/toggle')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ subtopicId: sub1Id });
    expect(toggle1.status).toBe(200);
    expect(toggle1.body.data.topic.progress.completionPercent).toBe(50);
    expect(toggle1.body.data.topic.progress.completed).toBe(false);

    const toggleWhole = await request(app)
      .post('/api/v1/dsa/arrays/toggle')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ completed: true });
    expect(toggleWhole.status).toBe(200);
    expect(toggleWhole.body.data.topic.progress.completed).toBe(true);
    expect(toggleWhole.body.data.topic.progress.completionPercent).toBe(100);

    const dsaSummary = await request(app)
      .get('/api/v1/dsa/progress')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(dsaSummary.status).toBe(200);
    expect(dsaSummary.body.data.summary.percent).toBe(100);

    const progRes = await request(app)
      .get('/api/v1/progress/overview')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(progRes.status).toBe(200);
    expect(progRes.body.data.overview.dsa.completedTopics).toBe(1);
    expect(progRes.body.data.overview.streaks.currentStreak).toBe(1);
    expect(progRes.body.data.overview.totalXp).toBe(40);
  });

  test('Pinned subjects on StudentProfile and VideoCourse overrides persist per user', async () => {
    const s1 = await registerStudent({ email: 'pins@learnix.test' });

    const pinRes = await request(app)
      .put('/api/v1/profile')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        pinnedSubjects: [
          { slug: 'arrays', title: 'Arrays', kind: 'dsa', subtitle: 'Beginner', to: '/dsa' },
        ],
      });
    expect(pinRes.status).toBe(200);
    expect(pinRes.body.data.profile.pinnedSubjects).toHaveLength(1);

    await VideoCourse.create({
      slug: 'striver-a2z-dsa',
      section: 'dsa',
      category: 'Complete DSA',
      title: 'Striver A2Z DSA Course',
      summary: 'Full playlist',
      videoUrl: 'https://www.youtube.com/playlist?list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz',
    });

    const listRes = await request(app)
      .get('/api/v1/courses?section=dsa')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.courses[0].videoUrl).toContain('PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz');

    const customRes = await request(app)
      .put('/api/v1/courses/striver-a2z-dsa/video')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ videoUrl: 'https://www.youtube.com/playlist?list=CUSTOM123', scope: 'personal' });
    expect(customRes.status).toBe(200);
    expect(customRes.body.data.course.videoUrl).toBe('https://www.youtube.com/playlist?list=CUSTOM123');
    expect(customRes.body.data.course.isPersonalOverride).toBe(true);
  });
});
