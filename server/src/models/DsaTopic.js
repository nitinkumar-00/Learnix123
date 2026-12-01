const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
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

const subtopicSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 600, default: '' },
  },
  { _id: true }
);

const dsaTopicSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    order: { type: Number, required: true, default: 1 },
    difficultyLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    resources: { type: [resourceSchema], default: [] },
    subtopics: { type: [subtopicSchema], default: [] },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

dsaTopicSchema.index({ order: 1 });

module.exports = mongoose.model('DsaTopic', dsaTopicSchema);
