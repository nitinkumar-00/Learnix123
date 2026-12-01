const path = require('path');
const dotenv = require('dotenv');

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || (nodeEnv === 'production' ? '' : 'learnix-dev-secret-change-me');

if (nodeEnv === 'production' && !jwtSecret) {
  throw new Error('FATAL: JWT_SECRET environment variable is required in production.');
}

if (nodeEnv !== 'production' && !process.env.JWT_SECRET && nodeEnv !== 'test') {
  console.warn('[env] Warning: JWT_SECRET not set; using development fallback.');
}

const clientUrlRaw = process.env.CLIENT_URL || 'http://localhost:5173';
const clientUrls = clientUrlRaw
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const uploadDirRaw = process.env.UPLOAD_DIR || 'uploads/resumes';
const uploadDir = path.isAbsolute(uploadDirRaw)
  ? uploadDirRaw
  : path.resolve(__dirname, '../../', uploadDirRaw);

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProd: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/learnix',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls,
  judge0: {
    apiUrl: (process.env.JUDGE0_API_URL || '').trim().replace(/\/+$/, ''),
    apiKey: (process.env.JUDGE0_API_KEY || '').trim(),
    apiHost: (process.env.JUDGE0_API_HOST || '').trim(),
  },
  uploadDir,
  maxUploadMb: Math.max(1, Number(process.env.MAX_UPLOAD_MB) || 5),
  enableCron: process.env.ENABLE_CRON !== 'false' && nodeEnv !== 'test',
};
