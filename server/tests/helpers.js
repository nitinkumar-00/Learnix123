const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const StudentProfile = require('../src/models/StudentProfile');
const StudentProgress = require('../src/models/StudentProgress');
const { signToken } = require('../src/services/auth.service');

async function registerStudent(overrides = {}) {
  const payload = {
    name: overrides.name || 'Test Student',
    email: overrides.email || `student-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@learnix.test`,
    password: overrides.password || 'Student1234',
  };
  const res = await request(app).post('/api/v1/auth/register').send(payload);
  return {
    res,
    token: res.body?.data?.token,
    user: res.body?.data?.user,
    credentials: payload,
  };
}

async function createAdminUser(overrides = {}) {
  const email = overrides.email || `admin-${Date.now()}@learnix.test`;
  const password = overrides.password || 'Admin1234';
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: overrides.name || 'Admin User',
    email,
    passwordHash,
    role: 'admin',
    isActive: true,
  });
  await Promise.all([
    StudentProfile.create({ user: user._id }),
    StudentProgress.create({ user: user._id }),
  ]);
  const token = signToken(user);
  return { user, token, credentials: { email, password } };
}

module.exports = {
  app,
  request,
  registerStudent,
  createAdminUser,
};
