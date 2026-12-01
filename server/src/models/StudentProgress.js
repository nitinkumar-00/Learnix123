const mongoose = require('mongoose');

const completedDsaTopicSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: 'DsaTopic', required: true },
    completedSubtopics: { type: [String], default: [] },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { _id: false }
);

const solvedProblemSchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingProblem', required: true },
    firstSolvedAt: { type: Date, default: Date.now },
    attempts: { type: Number, default: 1 },
  },
  { _id: false }
);

const dailyActivitySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    problemsSolved: { type: Number, default: 0 },
    submissions: { type: Number, default: 0 },
    notesCreated: { type: Number, default: 0 },
    stepsCompleted: { type: Number, default: 0 },
    minutesActive: { type: Number, default: 0 },
  },
  { _id: false }
);

const skillProgressSchema = new mongoose.Schema(
  {
    skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    percent: { type: Number, min: 0, max: 100, default: 0 },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const studentProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    completedDsaTopics: { type: [completedDsaTopicSchema], default: [] },
    solvedProblems: { type: [solvedProblemSchema], default: [] },
    dailyActivity: { type: [dailyActivitySchema], default: [] },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    skillProgress: { type: [skillProgressSchema], default: [] },
    totalXp: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudentProgress', studentProgressSchema);
