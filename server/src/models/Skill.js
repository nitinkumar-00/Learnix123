const mongoose = require('mongoose');

const SKILL_CATEGORIES = [
  'Programming',
  'Web Development',
  'Databases',
  'CS Fundamentals',
  'Tools and DevOps',
  'Soft Skills',
  'Aptitude',
  'Placement Preparation',
];

const skillResourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
    type: {
      type: String,
      enum: ['article', 'video', 'practice', 'doc'],
      default: 'article',
    },
  },
  { _id: false }
);

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: SKILL_CATEGORIES,
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    content: { type: String, default: '', maxlength: 50000 },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    resources: { type: [skillResourceSchema], default: [] },
    recommendedActivities: { type: [String], default: [] },
    relatedRoadmap: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Roadmap',
      default: null,
    },
  },
  { timestamps: true }
);

skillSchema.index({ category: 1 });

const Skill = mongoose.model('Skill', skillSchema);
Skill.SKILL_CATEGORIES = SKILL_CATEGORIES;

module.exports = Skill;
