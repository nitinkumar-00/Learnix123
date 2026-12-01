const mongoose = require('mongoose');

const NOTE_CATEGORIES = ['Lecture', 'Revision', 'Interview', 'Project', 'Other'];

const noteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      maxlength: [30000, 'Content cannot exceed 30,000 characters'],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: 80,
    },
    topic: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    category: {
      type: String,
      enum: NOTE_CATEGORIES,
      default: 'Lecture',
    },
    tags: { type: [String], default: [] },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

noteSchema.index({
  title: 'text',
  content: 'text',
  subject: 'text',
  topic: 'text',
  tags: 'text',
});
noteSchema.index({ user: 1, subject: 1 });
noteSchema.index({ user: 1, isPinned: -1, updatedAt: -1 });

const Note = mongoose.model('Note', noteSchema);
Note.NOTE_CATEGORIES = NOTE_CATEGORIES;

module.exports = Note;
