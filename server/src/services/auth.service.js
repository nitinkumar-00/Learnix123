const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const StudentProgress = require('../models/StudentProgress');
const ApiError = require('../utils/ApiError');

const BCRYPT_COST = 12;

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
  };
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function registerStudent({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict('Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'student',
    isActive: true,
    lastLoginAt: new Date(),
  });

  await Promise.all([
    StudentProfile.create({ user: user._id }),
    StudentProgress.create({ user: user._id }),
  ]);

  const token = signToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw ApiError.unauthorized('Invalid credentials');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Account is deactivated. Please contact administrator');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  const profile = await StudentProfile.findOne({ user: userId }).select('targetRole currentLevel college branch');
  return {
    ...sanitizeUser(user),
    profile: profile || null,
  };
}

async function logoutUser(userId) {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw ApiError.unauthorized('Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  user.tokenVersion += 1;
  await user.save();

  const token = signToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

module.exports = {
  BCRYPT_COST,
  sanitizeUser,
  signToken,
  registerStudent,
  loginUser,
  getCurrentUser,
  logoutUser,
  changePassword,
};
