const { app, request, registerStudent } = require('./helpers');
const Roadmap = require('../src/models/Roadmap');
const Skill = require('../src/models/Skill');

describe('Phase 2 – Roadmaps & Skills APIs', () => {
  test('Roadmap start, step toggle, completion, and personalized next recommendation', async () => {
    const s1 = await registerStudent({ email: 'rm@learnix.test' });

    await request(app)
      .put('/api/v1/profile')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({
        targetRole: 'Web Developer',
        currentLevel: 'Beginner',
        skills: ['HTML', 'CSS'],
      });

    const webRoadmap = await Roadmap.create({
      title: 'Full Stack Web Development',
      slug: 'web-development',
      description: 'Learn frontend and backend web development',
      category: 'Web Development',
      level: 'Beginner',
      estimatedWeeks: 10,
      targetRoles: ['Web Developer'],
      steps: [
        { stepId: 'step-1', order: 1, title: 'HTML & CSS Basics', description: 'Semantic HTML and responsive layouts', topics: ['HTML', 'CSS'] },
        { stepId: 'step-2', order: 2, title: 'React Fundamentals', description: 'Components, state, hooks', topics: ['React'] },
      ],
    });

    await Roadmap.create({
      title: 'Backend Engineering',
      slug: 'backend-dev',
      description: 'APIs and Databases',
      category: 'Backend',
      level: 'Intermediate',
      estimatedWeeks: 8,
      targetRoles: ['Data/Backend'],
      steps: [{ stepId: 'b-1', order: 1, title: 'REST APIs', description: 'Build APIs', topics: ['Node.js'] }],
    });

    // Before starting any roadmap
    const recBefore = await request(app)
      .get('/api/v1/roadmaps/recommendations/next')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(recBefore.status).toBe(200);
    expect(recBefore.body.data.needsOnboarding).toBe(false);
    expect(recBefore.body.data.suggestedRoadmaps[0].slug).toBe('web-development');

    // Start and toggle step-1
    const startRes = await request(app)
      .post(`/api/v1/roadmaps/${webRoadmap.slug}/start`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(startRes.status).toBe(200);
    expect(startRes.body.data.roadmap.progress.started).toBe(true);

    const toggle1 = await request(app)
      .post(`/api/v1/roadmaps/${webRoadmap.slug}/steps/step-1/toggle`)
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ completed: true });
    expect(toggle1.status).toBe(200);
    expect(toggle1.body.data.roadmap.progress.percent).toBe(50);

    const recMid = await request(app)
      .get('/api/v1/roadmaps/recommendations/next')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(recMid.body.data.nextStep.step.stepId).toBe('step-2');

    // Complete step-2
    const toggle2 = await request(app)
      .post(`/api/v1/roadmaps/${webRoadmap.slug}/steps/step-2/toggle`)
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ completed: true });
    expect(toggle2.body.data.roadmap.progress.percent).toBe(100);
    expect(toggle2.body.data.roadmap.progress.completedAt).toBeTruthy();
  });

  test('Skills grouping, progress update, and skill recommendations work end to end', async () => {
    const s1 = await registerStudent({ email: 'skill@learnix.test' });
    const rm = await Roadmap.create({
      title: 'Web Roadmap',
      slug: 'web-roadmap',
      description: 'Web track',
      category: 'Web Development',
      level: 'Beginner',
      estimatedWeeks: 8,
      targetRoles: ['Web Developer'],
      steps: [{ stepId: 's1', order: 1, title: 'React Basics', description: 'UI', topics: ['React'] }],
    });

    const reactSkill = await Skill.create({
      name: 'React.js',
      slug: 'react-js',
      category: 'Web Development',
      description: 'Component-driven UI library',
      level: 'Intermediate',
      relatedRoadmap: rm._id,
    });

    const sqlSkill = await Skill.create({
      name: 'SQL Queries',
      slug: 'sql-queries',
      category: 'Databases',
      description: 'Relational databases and joins',
      level: 'Beginner',
    });

    await request(app)
      .post(`/api/v1/roadmaps/${rm.slug}/start`)
      .set('Authorization', `Bearer ${s1.token}`);

    const listRes = await request(app)
      .get('/api/v1/skills')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(listRes.status).toBe(200);
    expect(Object.keys(listRes.body.data.grouped)).toContain('Web Development');

    const updRes = await request(app)
      .post(`/api/v1/skills/${sqlSkill._id}/progress`)
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ status: 'completed' });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.skill.progress.percent).toBe(100);
    expect(updRes.body.data.skill.progress.status).toBe('completed');

    const recRes = await request(app)
      .get('/api/v1/skills/recommendations')
      .set('Authorization', `Bearer ${s1.token}`);
    expect(recRes.status).toBe(200);
    expect(recRes.body.data.recommendations.some((r) => r._id === reactSkill._id.toString())).toBe(true);
    // Completed skill should not be recommended
    expect(recRes.body.data.recommendations.some((r) => r._id === sqlSkill._id.toString())).toBe(false);
  });
});
