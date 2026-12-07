const { seedDatabase } = require('../src/seed/seed');
const { verifyAllProblems } = require('../src/seed/verifySeedProblems');
const { createOrPromoteAdmin } = require('../src/scripts/createAdmin');
const CodingProblem = require('../src/models/CodingProblem');
const DsaTopic = require('../src/models/DsaTopic');
const Roadmap = require('../src/models/Roadmap');
const Skill = require('../src/models/Skill');
const Event = require('../src/models/Event');
const VideoCourse = require('../src/models/VideoCourse');
const User = require('../src/models/User');

describe('Phase 3 – Seed Data, Problem Verification & Admin Bootstrap', () => {
  test('All 30 seeded coding problems (10 Easy, 12 Medium, 8 Hard) pass reference JS execution on every sample & hidden test case', () => {
    const summary = verifyAllProblems();
    expect(summary.totalProblems).toBe(30);
    expect(summary.counts).toEqual({ Easy: 10, Medium: 12, Hard: 8 });
    expect(summary.totalCases).toBeGreaterThanOrEqual(150);
  });

  test('seedDatabase is idempotent across repeated runs and populates all collections', async () => {
    const first = await seedDatabase();
    expect(first.dsaTopics).toBe(11);
    expect(first.problems).toBe(30);
    expect(first.roadmaps).toBe(5);
    expect(first.skills).toBeGreaterThanOrEqual(10);
    expect(first.events).toBeGreaterThanOrEqual(6);
    expect(first.videoCourses).toBeGreaterThanOrEqual(7);

    // Run a second time to verify idempotent upserts (no duplicates, no crash)
    await seedDatabase();

    expect(await DsaTopic.countDocuments()).toBe(11);
    expect(await CodingProblem.countDocuments()).toBe(30);
    expect(await Roadmap.countDocuments()).toBe(5);
    expect(await Skill.countDocuments()).toBe(first.skills);
    expect(await Event.countDocuments()).toBe(first.events);
    expect(await VideoCourse.countDocuments()).toBe(first.videoCourses);

    const arraysTopic = await DsaTopic.findOne({ slug: 'arrays' }).lean();
    expect(arraysTopic.content.length).toBeGreaterThan(50);
    expect(arraysTopic.subtopics[0].content.length).toBeGreaterThan(50);
    expect(arraysTopic.subtopics[0].codeExample.length).toBeGreaterThan(20);

    const webRoadmap = await Roadmap.findOne({ slug: 'web-development' }).lean();
    expect(webRoadmap.overviewNotes.length).toBeGreaterThan(30);
    expect(webRoadmap.steps[0].content.length).toBeGreaterThan(50);

    const cppSkill = await Skill.findOne({ slug: 'cpp-stl' }).lean();
    expect(cppSkill.content.length).toBeGreaterThan(50);
  });

  test('createOrPromoteAdmin creates admin and idempotently updates existing user to admin', async () => {
    const res1 = await createOrPromoteAdmin({
      name: 'Primary Admin',
      email: 'admin@learnix.test',
      password: 'AdminPassword123',
    });
    expect(res1.action).toBe('created');
    expect(res1.user.role).toBe('admin');

    const res2 = await createOrPromoteAdmin({
      name: 'Updated Admin',
      email: 'admin@learnix.test',
      password: 'AdminPassword456',
    });
    expect(res2.action).toBe('updated');
    expect(await User.countDocuments({ email: 'admin@learnix.test' })).toBe(1);
  });
});
