const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const DsaTopic = require('../models/DsaTopic');
const CodingProblem = require('../models/CodingProblem');
const Roadmap = require('../models/Roadmap');
const Skill = require('../models/Skill');
const Event = require('../models/Event');
const VideoCourse = require('../models/VideoCourse');

const dsaTopicsData = require('./data/dsaTopics.json');
const problemsData = require('./data/problems.json');
const roadmapsData = require('./data/roadmaps.json');
const skillsData = require('./data/skills.json');
const eventsData = require('./data/events.json');
const videoCoursesData = require('./data/videoCourses.json');

async function seedDatabase() {
  const dsaSlugMap = new Map();
  for (const topic of dsaTopicsData) {
    const doc = await DsaTopic.findOneAndUpdate(
      { slug: topic.slug },
      { $set: { ...topic, isPublished: true } },
      { upsert: true, new: true, runValidators: true }
    );
    dsaSlugMap.set(topic.slug, doc._id);
  }

  let problemsUpserted = 0;
  for (const prob of problemsData) {
    const { dsaTopicSlug, ...rest } = prob;
    const dsaTopic = dsaTopicSlug ? dsaSlugMap.get(dsaTopicSlug) || null : null;
    await CodingProblem.findOneAndUpdate(
      { slug: prob.slug },
      { $set: { ...rest, dsaTopic, isPublished: true } },
      { upsert: true, new: true, runValidators: true }
    );
    problemsUpserted += 1;
  }

  const roadmapSlugMap = new Map();
  for (const rm of roadmapsData) {
    const doc = await Roadmap.findOneAndUpdate(
      { slug: rm.slug },
      { $set: { ...rm, isPublished: true } },
      { upsert: true, new: true, runValidators: true }
    );
    roadmapSlugMap.set(rm.slug, doc._id);
  }

  let skillsUpserted = 0;
  for (const sk of skillsData) {
    const { relatedRoadmapSlug, ...rest } = sk;
    const relatedRoadmap = relatedRoadmapSlug ? roadmapSlugMap.get(relatedRoadmapSlug) || null : null;
    await Skill.findOneAndUpdate(
      { slug: sk.slug },
      { $set: { ...rest, relatedRoadmap } },
      { upsert: true, new: true, runValidators: true }
    );
    skillsUpserted += 1;
  }

  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const HOUR_MS = 60 * 60 * 1000;
  let eventsUpserted = 0;
  for (const ev of eventsData) {
    const { offsetDaysStart, durationHours, deadlineOffsetDays, ...rest } = ev;
    const startDate = new Date(now + offsetDaysStart * DAY_MS);
    const endDate = new Date(startDate.getTime() + durationHours * HOUR_MS);
    const registrationDeadline = new Date(now + deadlineOffsetDays * DAY_MS);

    await Event.findOneAndUpdate(
      { title: ev.title },
      {
        $set: {
          ...rest,
          startDate,
          endDate,
          registrationDeadline,
          isPublished: true,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    eventsUpserted += 1;
  }

  let coursesUpserted = 0;
  for (const course of videoCoursesData) {
    await VideoCourse.findOneAndUpdate(
      { slug: course.slug },
      { $set: { ...course, isPublished: true } },
      { upsert: true, new: true, runValidators: true }
    );
    coursesUpserted += 1;
  }

  return {
    dsaTopics: dsaSlugMap.size,
    problems: problemsUpserted,
    roadmaps: roadmapSlugMap.size,
    skills: skillsUpserted,
    events: eventsUpserted,
    videoCourses: coursesUpserted,
  };
}

async function run() {
  await connectDB(env.mongoUri);
  try {
    const counts = await seedDatabase();
    console.log('[seed] Database seeded successfully:', counts);
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  run().catch((err) => {
    console.error('[seed] Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
