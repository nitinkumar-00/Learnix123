const mongoose = require('mongoose');

const keyQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 500 },
    answer: { type: String, required: true, trim: true, maxlength: 4000 },
    tag: { type: String, trim: true, maxlength: 60, default: 'Frequently Asked' },
  },
  { _id: false }
);

const videoCourseSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    section: {
      type: String,
      enum: ['placement', 'dsa'],
      default: 'placement',
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    instructor: { type: String, trim: true, maxlength: 120, default: '' },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    durationLabel: { type: String, trim: true, maxlength: 80, default: '' },
    summary: { type: String, required: true, trim: true, maxlength: 800 },
    guideContent: { type: String, default: '', maxlength: 50000 },
    keyQuestions: { type: [keyQuestionSchema], default: [] },
    videoUrl: { type: String, trim: true, maxlength: 500, default: '' },
    order: { type: Number, default: 1 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

videoCourseSchema.index({ section: 1, order: 1 });

module.exports = mongoose.model('VideoCourse', videoCourseSchema);
