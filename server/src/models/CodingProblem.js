const mongoose = require('mongoose');

const exampleSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    output: { type: String, default: '' },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    expectedOutput: { type: String, required: true },
  },
  { _id: false }
);

const codingProblemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: true,
    },
    topicTags: { type: [String], default: [] },
    dsaTopic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DsaTopic',
      default: null,
    },
    constraints: { type: String, default: '' },
    examples: { type: [exampleSchema], default: [] },
    sampleTestCases: {
      type: [testCaseSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length >= 1,
        message: 'At least one sample test case is required',
      },
    },
    hiddenTestCases: {
      type: [testCaseSchema],
      select: false,
      default: [],
    },
    starterCode: {
      cpp: { type: String, default: '' },
      java: { type: String, default: '' },
      python: { type: String, default: '' },
      javascript: { type: String, default: '' },
    },
    timeLimitSec: { type: Number, default: 2, min: 1, max: 15 },
    memoryLimitMb: { type: Number, default: 256, min: 32, max: 1024 },
    scheduledDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'scheduledDate must be YYYY-MM-DD'],
      default: undefined,
    },
    isPublished: { type: Boolean, default: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

codingProblemSchema.index({ difficulty: 1 });
codingProblemSchema.index({ topicTags: 1 });
codingProblemSchema.index({ scheduledDate: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('CodingProblem', codingProblemSchema);
