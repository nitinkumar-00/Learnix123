const mongoose = require('mongoose');

const roadmapResourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const roadmapStepSchema = new mongoose.Schema(
  {
    stepId: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 1200 },
    content: { type: String, default: '', maxlength: 50000 },
    keyTakeaways: { type: [String], default: [] },
    practiceProblemSlugs: { type: [String], default: [] },
    resources: { type: [roadmapResourceSchema], default: [] },
    estimatedHours: { type: Number, default: 4, min: 1 },
    topics: { type: [String], default: [] },
  },
  { _id: false }
);

const roadmapSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    overviewNotes: { type: String, default: '', maxlength: 50000 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    estimatedWeeks: { type: Number, default: 6, min: 1 },
    targetRoles: {
      type: [String],
      default: [],
    },
    steps: { type: [roadmapStepSchema], default: [] },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Roadmap', roadmapSchema);
