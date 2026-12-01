const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const StudentProgress = require('../models/StudentProgress');
const { BCRYPT_COST } = require('../services/auth.service');

function parseCliArgs(argv) {
  const args = {};
  for (const arg of argv) {
    if (arg.startsWith('--name=')) args.name = arg.slice(7);
    else if (arg.startsWith('--email=')) args.email = arg.slice(8);
    else if (arg.startsWith('--password=')) args.password = arg.slice(11);
  }
  return args;
}

async function createOrPromoteAdmin({ name, email, password }) {
  const cleanName = (name || 'Learnix Admin').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = password || '';

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Valid ADMIN_EMAIL (or --email=...) is required.');
  }
  if (
    !cleanPassword ||
    cleanPassword.length < 8 ||
    !/[A-Za-z]/.test(cleanPassword) ||
    !/\d/.test(cleanPassword)
  ) {
    throw new Error(
      'Valid ADMIN_PASSWORD (or --password=...) is required: min 8 chars with letters and numbers.'
    );
  }

  const passwordHash = await bcrypt.hash(cleanPassword, BCRYPT_COST);

  let user = await User.findOne({ email: cleanEmail }).select('+passwordHash');
  let action = 'created';
  if (user) {
    action = 'updated';
    user.name = cleanName;
    user.role = 'admin';
    user.isActive = true;
    user.passwordHash = passwordHash;
    user.tokenVersion += 1;
    await user.save();
  } else {
    user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: 'admin',
      isActive: true,
    });
  }

  await Promise.all([
    StudentProfile.updateOne({ user: user._id }, { $setOnInsert: { user: user._id } }, { upsert: true }),
    StudentProgress.updateOne({ user: user._id }, { $setOnInsert: { user: user._id } }, { upsert: true }),
  ]);

  return { action, user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role } };
}

async function run() {
  const cli = parseCliArgs(process.argv.slice(2));
  const name = cli.name || process.env.ADMIN_NAME || 'Learnix Admin';
  const email = cli.email || process.env.ADMIN_EMAIL;
  const password = cli.password || process.env.ADMIN_PASSWORD;

  await connectDB(env.mongoUri);
  try {
    const result = await createOrPromoteAdmin({ name, email, password });
    console.log(`[create-admin] Admin ${result.action}: ${result.user.email} (${result.user.role})`);
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  run().catch((err) => {
    console.error('[create-admin] Error:', err.message);
    process.exit(1);
  });
}

module.exports = { createOrPromoteAdmin };
