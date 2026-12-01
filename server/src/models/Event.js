const mongoose = require('mongoose');

const EVENT_TYPES = ['Hackathon', 'Workshop', 'Competition', 'Seminar', 'Webinar'];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    type: {
      type: String,
      enum: EVENT_TYPES,
      required: true,
    },
    mode: {
      type: String,
      enum: ['online', 'offline'],
      required: true,
    },
    venue: { type: String, trim: true, maxlength: 200, default: '' },
    link: { type: String, trim: true, maxlength: 500, default: '' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    registrationDeadline: { type: Date, required: true },
    capacity: { type: Number, min: 1, default: null },
    organizer: { type: String, required: true, trim: true, maxlength: 140 },
    tags: { type: [String], default: [] },
    isPublished: { type: Boolean, default: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

eventSchema.index({ startDate: 1 });

const Event = mongoose.model('Event', eventSchema);
Event.EVENT_TYPES = EVENT_TYPES;

module.exports = Event;
