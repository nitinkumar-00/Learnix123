const cron = require('node-cron');
const User = require('../models/User');
const StudentProgress = require('../models/StudentProgress');
const Event = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const RoadmapProgress = require('../models/RoadmapProgress');
const problemService = require('../services/problem.service');
const notificationService = require('../services/notification.service');
const { getIstDateString } = require('../utils/dates');

const IST_TZ = 'Asia/Kolkata';
let scheduledTasks = [];

async function runDailyProblemJob(dateStr = getIstDateString()) {
  const { problem } = await problemService.resolveDailyProblemForDate(dateStr);
  if (!problem) return 0;

  const students = await User.find({ role: 'student', isActive: true }).select('_id').lean();
  let createdCount = 0;

  for (const s of students) {
    const res = await notificationService.createNotificationSafe({
      user: s._id,
      type: 'daily_problem',
      title: `Daily Problem: ${problem.title}`,
      message: `Today's ${problem.difficulty} challenge is ready. Solve "${problem.title}" to keep your coding streak going!`,
      link: `/problems/${problem.slug}`,
      dedupeKey: `daily_problem:${dateStr}`,
    });
    if (res.created) createdCount += 1;
  }

  return createdCount;
}

async function runLearningReminderJob(dateStr = getIstDateString()) {
  const students = await User.find({ role: 'student', isActive: true }).select('_id').lean();
  const progressDocs = await StudentProgress.find({
    user: { $in: students.map((s) => s._id) },
  })
    .select('user dailyActivity currentStreak')
    .lean();

  const progressMap = new Map(progressDocs.map((p) => [p.user.toString(), p]));
  let createdCount = 0;

  for (const s of students) {
    const prog = progressMap.get(s._id.toString());
    const todayEntry = (prog?.dailyActivity || []).find((d) => d.date === dateStr);
    const todayTotal = todayEntry
      ? (todayEntry.problemsSolved || 0) +
        (todayEntry.submissions || 0) +
        (todayEntry.notesCreated || 0) +
        (todayEntry.stepsCompleted || 0) +
        (todayEntry.minutesActive || 0)
      : 0;

    if (todayTotal > 0) continue;

    const streak = prog?.currentStreak || 0;
    const message =
      streak > 0
        ? `You haven't logged activity today yet. Complete a problem or roadmap step to protect your ${streak}-day streak!`
        : `Take 15 minutes today to solve a coding problem or complete a DSA subtopic and start a new streak!`;

    const res = await notificationService.createNotificationSafe({
      user: s._id,
      type: 'learning_reminder',
      title: 'Daily Learning Reminder',
      message,
      link: '/daily-problem',
      dedupeKey: `learning_reminder:${dateStr}`,
    });
    if (res.created) createdCount += 1;
  }

  return createdCount;
}

async function runEventAlertsJob(now = new Date()) {
  const dateStr = getIstDateString(now);
  const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [students, soonEvents, upcomingEvents] = await Promise.all([
    User.find({ role: 'student', isActive: true }).select('_id').lean(),
    Event.find({
      isPublished: true,
      startDate: { $gte: now, $lte: in48Hours },
    }).lean(),
    Event.find({
      isPublished: true,
      startDate: { $gte: now, $lte: in7Days },
      registrationDeadline: { $gte: now },
    })
      .sort({ startDate: 1 })
      .lean(),
  ]);

  let createdCount = 0;

  // 1) Reminders for registered events starting within 48 hours
  if (soonEvents.length > 0) {
    const regs = await EventRegistration.find({
      event: { $in: soonEvents.map((e) => e._id) },
      status: 'registered',
    }).lean();

    const soonMap = new Map(soonEvents.map((e) => [e._id.toString(), e]));
    for (const reg of regs) {
      const ev = soonMap.get(reg.event.toString());
      if (!ev) continue;
      const res = await notificationService.createNotificationSafe({
        user: reg.user,
        type: 'event',
        title: `Upcoming Event: ${ev.title}`,
        message: `"${ev.title}" starts within 48 hours (${ev.mode}${ev.venue ? ` at ${ev.venue}` : ''}).`,
        link: '/events',
        dedupeKey: `event_reminder:${ev._id}:${dateStr}`,
      });
      if (res.created) createdCount += 1;
    }
  }

  // 2) Suggestions for upcoming events students have NOT registered for
  if (upcomingEvents.length > 0 && students.length > 0) {
    const allRegs = await EventRegistration.find({
      user: { $in: students.map((s) => s._id) },
      event: { $in: upcomingEvents.map((e) => e._id) },
      status: { $in: ['registered', 'attended'] },
    }).lean();

    const userRegSet = new Set(allRegs.map((r) => `${r.user.toString()}:${r.event.toString()}`));

    for (const s of students) {
      const candidate = upcomingEvents.find(
        (ev) => !userRegSet.has(`${s._id.toString()}:${ev._id.toString()}`)
      );
      if (!candidate) continue;

      const res = await notificationService.createNotificationSafe({
        user: s._id,
        type: 'event',
        title: `Event Suggestion: ${candidate.title}`,
        message: `Registration is open for "${candidate.title}" (${candidate.type}). Reserve your spot before the deadline.`,
        link: '/events',
        dedupeKey: `event_suggestion:${dateStr}`,
      });
      if (res.created) createdCount += 1;
    }
  }

  return createdCount;
}

async function runRoadmapReminderJob(now = new Date()) {
  const dateStr = getIstDateString(now);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  const staleProgress = await RoadmapProgress.find({
    completedAt: null,
    lastActivityAt: { $lte: threeDaysAgo },
  })
    .populate('roadmap', 'title slug isPublished')
    .populate('user', '_id role isActive')
    .lean();

  let createdCount = 0;
  for (const rp of staleProgress) {
    if (!rp.user || rp.user.role !== 'student' || !rp.user.isActive) continue;
    if (!rp.roadmap || !rp.roadmap.isPublished) continue;

    const res = await notificationService.createNotificationSafe({
      user: rp.user._id,
      type: 'roadmap',
      title: `Continue Roadmap: ${rp.roadmap.title}`,
      message: `It has been over 3 days since your last step in "${rp.roadmap.title}". Pick up your next milestone today!`,
      link: `/roadmaps/${rp.roadmap.slug}`,
      dedupeKey: `roadmap_reminder:${rp.roadmap._id}:${dateStr}`,
    });
    if (res.created) createdCount += 1;
  }

  return createdCount;
}

async function runAllNotificationJobs(now = new Date()) {
  const dateStr = getIstDateString(now);
  const [dailyProblemCreated, learningRemindersCreated, eventAlertsCreated, roadmapRemindersCreated] =
    await Promise.all([
      runDailyProblemJob(dateStr),
      runLearningReminderJob(dateStr),
      runEventAlertsJob(now),
      runRoadmapReminderJob(now),
    ]);

  return {
    date: dateStr,
    dailyProblemCreated,
    learningRemindersCreated,
    eventAlertsCreated,
    roadmapRemindersCreated,
  };
}

function safeJobWrapper(name, fn) {
  return async () => {
    try {
      const count = await fn();
      if (process.env.NODE_ENV !== 'test') {
        console.log(`[cron] ${name} completed. Notifications created: ${count}`);
      }
    } catch (err) {
      console.error(`[cron] ${name} failed:`, err);
    }
  };
}

function startScheduler() {
  if (scheduledTasks.length > 0) return;

  // 08:00 IST – Daily coding problem notification
  scheduledTasks.push(
    cron.schedule('0 8 * * *', safeJobWrapper('daily_problem_0800', () => runDailyProblemJob()), {
      timezone: IST_TZ,
    })
  );

  // 09:00 IST – Event reminders/suggestions & 3-day roadmap inactivity nudges
  scheduledTasks.push(
    cron.schedule(
      '0 9 * * *',
      safeJobWrapper('events_and_roadmap_0900', async () => {
        const events = await runEventAlertsJob();
        const roadmaps = await runRoadmapReminderJob();
        return events + roadmaps;
      }),
      { timezone: IST_TZ }
    )
  );

  // 18:00 IST – Daily learning & streak reminder for inactive students
  scheduledTasks.push(
    cron.schedule('0 18 * * *', safeJobWrapper('learning_reminder_1800', () => runLearningReminderJob()), {
      timezone: IST_TZ,
    })
  );

  if (process.env.NODE_ENV !== 'test') {
    console.log('[cron] Notification scheduler started (Asia/Kolkata)');
  }
}

function stopScheduler() {
  for (const task of scheduledTasks) {
    task.stop();
  }
  scheduledTasks = [];
}

module.exports = {
  runDailyProblemJob,
  runLearningReminderJob,
  runEventAlertsJob,
  runRoadmapReminderJob,
  runAllNotificationJobs,
  startScheduler,
  stopScheduler,
};
