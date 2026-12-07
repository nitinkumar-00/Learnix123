const mongoose = require('mongoose');

const educationItemSchema = new mongoose.Schema(
  {
    degree: { type: String, required: true, trim: true, maxlength: 120 },
    institution: { type: String, required: true, trim: true, maxlength: 160 },
    startYear: { type: Number, min: 1970, max: 2100 },
    endYear: { type: Number, min: 1970, max: 2100 },
    grade: { type: String, trim: true, maxlength: 40 },
  },
  { _id: true }
);

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    college: { type: String, trim: true, maxlength: 160, default: '' },
    branch: { type: String, trim: true, maxlength: 120, default: '' },
    year: { type: String, trim: true, maxlength: 30, default: '' },
    rollNumber: { type: String, trim: true, maxlength: 50, default: '' },
    bio: { type: String, trim: true, maxlength: 1000, default: '' },
    targetRole: {
      type: String,
      enum: ['', 'Web Developer', 'Software Engineer/SDE', 'Data/Backend'],
      default: '',
    },
    currentLevel: {
      type: String,
      enum: ['', 'Beginner', 'Intermediate', 'Advanced'],
      default: '',
    },
    education: { type: [educationItemSchema], default: [] },
    skills: { type: [String], default: [] },
    links: {
      github: { type: String, trim: true, maxlength: 250, default: '' },
      linkedin: { type: String, trim: true, maxlength: 250, default: '' },
      portfolio: { type: String, trim: true, maxlength: 250, default: '' },
    },
    avatarUrl: { type: String, trim: true, maxlength: 300, default: '' },
    pinnedSubjects: {
      type: [
        {
          slug: { type: String, required: true, trim: true, maxlength: 140 },
          title: { type: String, required: true, trim: true, maxlength: 140 },
          kind: { type: String, enum: ['dsa', 'roadmap', 'skill'], default: 'dsa' },
          subtitle: { type: String, trim: true, maxlength: 160, default: '' },
          to: { type: String, required: true, trim: true, maxlength: 200 },
        },
      ],
      default: [],
    },
    customVideoLinks: {
      type: [
        {
          key: { type: String, required: true, trim: true, maxlength: 120 },
          title: { type: String, trim: true, maxlength: 160, default: '' },
          videoUrl: { type: String, required: true, trim: true, maxlength: 500 },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
