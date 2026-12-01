const mongoose = require('mongoose');

const STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGO_URI is required to connect to MongoDB.');
  }
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }
  return conn;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDbHealth() {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    state: STATE_LABELS[readyState] || 'unknown',
    name: mongoose.connection.name || null,
  };
}

module.exports = {
  connectDB,
  disconnectDB,
  getDbHealth,
};
