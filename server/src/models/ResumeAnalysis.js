const mongoose = require('mongoose');

const sectionStatusSchema = new mongoose.Schema(
  {
    found: { type: Boolean, default: false },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const suggestionSchema = new mongoose.Schema(
  {
    severity: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    section: { type: String, required: true },
    message: { type: String, required: true },
  },
  { _id: false }
);

const resumeAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
    },
    extractedText: { type: String, required: true },
    sections: {
      education: { type: sectionStatusSchema, default: () => ({}) },
      skills: { type: sectionStatusSchema, default: () => ({}) },
      projects: { type: sectionStatusSchema, default: () => ({}) },
      experience: { type: sectionStatusSchema, default: () => ({}) },
      contact: { type: sectionStatusSchema, default: () => ({}) },
      summary: { type: sectionStatusSchema, default: () => ({}) },
      certifications: { type: sectionStatusSchema, default: () => ({}) },
    },
    missingSections: { type: [String], default: [] },
    score: { type: Number, required: true, min: 0, max: 100 },
    scoreBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
    suggestions: { type: [suggestionSchema], default: [] },
    keywordsFound: { type: [String], default: [] },
    assessment: {
      type: String,
      enum: ['Poor', 'Fair', 'Good', 'Excellent'],
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

resumeAnalysisSchema.index({ user: 1, createdAt: -1 });
resumeAnalysisSchema.index({ resume: 1 });

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
