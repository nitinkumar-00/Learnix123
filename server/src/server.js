const fs = require('fs');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');
const { startScheduler, stopScheduler } = require('./jobs/dailyNotifications.job');

async function startServer() {
  fs.mkdirSync(env.uploadDir, { recursive: true });
  await connectDB(env.mongoUri);

  if (env.enableCron) {
    startScheduler();
  }

  const server = app.listen(env.port, () => {
    console.log(`[server] Learnix API listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    stopScheduler();
    server.close(async () => {
      await disconnectDB();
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
