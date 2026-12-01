const mongoose = require('mongoose');

const testResultSchema = new mongoose.Schema(
  {
    testIndex: { type: Number, required: true },
    isHidden: { type: Boolean, default: false },
    passed: { type: Boolean, required: true },
    stdout: { type: String },
    stderr: { type: String },
    expected: { type: String },
    timeMs: { type: Number, default: 0 },
    memoryKb: { type: Number, default: 0 },
  },
  { _id: false }
);

const codingSubmissionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    problem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CodingProblem',
      required: true,
    },
    language: {
      type: String,
      enum: ['cpp', 'java', 'python', 'javascript'],
      required: true,
    },
    sourceCode: {
      type: String,
      required: true,
      maxlength: 65536,
    },
    mode: {
      type: String,
      enum: ['run', 'submit'],
      required: true,
    },
    status: {
      type: String,
      enum: [
        'Accepted',
        'Wrong Answer',
        'Compilation Error',
        'Runtime Error',
        'Time Limit Exceeded',
        'Internal Error',
      ],
      required: true,
    },
    results: { type: [testResultSchema], default: [] },
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    isDailyProblem: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

codingSubmissionSchema.index({ user: 1, problem: 1, createdAt: -1 });
codingSubmissionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('CodingSubmission', codingSubmissionSchema);
