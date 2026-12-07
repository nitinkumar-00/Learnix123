const fs = require('fs');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { ensureLocalMongo } = require('./config/localMongo');
const app = require('./app');
const { startScheduler, stopScheduler } = require('./jobs/dailyNotifications.job');

async function bootstrapEmptyDevDatabase() {
  if (env.nodeEnv !== 'development') return;
  const User = require('./models/User');
  const DsaTopic = require('./models/DsaTopic');
  const VideoCourse = require('./models/VideoCourse');
  const [userCount, dsaCount, striverCourse, oopsCourse] = await Promise.all([
    User.countDocuments(),
    DsaTopic.countDocuments(),
    VideoCourse.findOne({ slug: 'striver-a2z-dsa' }).select('videoUrl').lean(),
    VideoCourse.findOne({ slug: 'placement-oops' }).select('videoUrl').lean(),
  ]);
  const needsCourseUpgrade =
    !striverCourse ||
    (striverCourse.videoUrl && striverCourse.videoUrl.includes('/playlist?list=PLgUwDviBIf0oF6QL8m22w1hIDC1vJ_BHz')) ||
    !oopsCourse ||
    (oopsCourse.videoUrl && oopsCourse.videoUrl.includes('BgtxnyvLHic'));
  if (dsaCount === 0 || needsCourseUpgrade) {
    console.log('[seed] Ensuring Learnix curriculum & video courses...');
    const { seedDatabase } = require('./seed/seed');
    const summary = await seedDatabase();
    console.log('[seed] Initial dataset ready:', summary);
  }
  if (userCount === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const { createOrPromoteAdmin } = require('./scripts/createAdmin');
    await createOrPromoteAdmin({
      name: process.env.ADMIN_NAME || 'Learnix Admin',
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    console.log(`[seed] Initial admin account ready (${process.env.ADMIN_EMAIL}).`);
  }
}

async function startServer() {
  fs.mkdirSync(env.uploadDir, { recursive: true });
  await ensureLocalMongo(env.mongoUri, { nodeEnv: env.nodeEnv, isTest: env.isTest });
  await connectDB(env.mongoUri);
  await bootstrapEmptyDevDatabase();

  if (env.enableCron) {
    startScheduler();
  }

  const server = app.listen(env.port, () => {
    console.log(`[server] Learnix API listening on port ${env.port} (${env.nodeEnv})`);
  });

  let isShuttingDown = false;
  const shutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    stopScheduler();
    const forceTimer = setTimeout(async () => {
      await disconnectDB().catch(() => {});
      process.exit(0);
    }, 2000);
    forceTimer.unref();

    server.closeAllConnections?.();
    server.close(async () => {
      clearTimeout(forceTimer);
      await disconnectDB().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[server] Startup failed:', err);
    process.exit(1);
  });
}

module.exports = { startServer };
