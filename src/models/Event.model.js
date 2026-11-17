import mongoose from 'mongoose';
import {
  DEFAULT_EVENT_TEMPLATE_ID,
  EVENT_STATUSES,
  EVENT_TYPES,
} from '../utils/common/index.js';

const eventSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 80,
  },
  eventType: {
    type: String,
    required: true,
    enum: EVENT_TYPES,
    default: 'wedding',
  },
  customEventType: { type: String, trim: true, maxlength: 40, default: null },
  description: { type: String, trim: true, maxlength: 500, default: null },
  eventDate: { type: Date, required: true, index: true },
  eventTime: {
    type: String,
    trim: true,
    match: [/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'eventTime must use HH:mm format.'],
    default: null,
  },
  venueName: { type: String, trim: true, maxlength: 80, default: null },
  venueAddress: { type: String, trim: true, maxlength: 160, default: null },
  mapsUrl: { type: String, trim: true, maxlength: 2048, default: null },
  hostNames: { type: String, trim: true, maxlength: 80, default: null },
  coverImagePath: { type: String, trim: true, maxlength: 2048, default: null },
  coverImagePublicId: { type: String, trim: true, maxlength: 255, default: null },
  templateId: { type: String, trim: true, default: DEFAULT_EVENT_TEMPLATE_ID },
  status: { type: String, enum: EVENT_STATUSES, default: 'draft', index: true },
  mediaCount: { type: Number, min: 0, default: 0, select: false },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      const id = result._id.toString();
      result.id = id;
      if (result.ownerId) result.ownerId = result.ownerId.toString();
      if (result.eventDate instanceof Date) {
        result.eventDate = result.eventDate.toISOString().slice(0, 10);
      }
      delete result._id;
      delete result.__v;
      delete result.coverImagePublicId;
      delete result.mediaCount;
      return result;
    },
  },
});

eventSchema.index({ ownerId: 1, eventDate: 1 });

export const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
