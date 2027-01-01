import mongoose from 'mongoose';
import { RSVP_STATUSES } from '../utils/common/index.js';

const rsvpSchema = new mongoose.Schema({
  invitationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invitation',
    required: true,
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  guestName: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100,
  },
  status: {
    type: String,
    enum: RSVP_STATUSES,
    default: 'attending',
    required: true,
  },
  guestsCount: {
    type: Number,
    min: 1,
    max: 20,
    default: 1,
    validate: {
      validator: Number.isInteger,
      message: 'guestsCount must be a whole number.',
    },
  },
  phone: { type: String, trim: true, maxlength: 30, default: null },
  message: { type: String, trim: true, maxlength: 500, default: null },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      result.id = result._id.toString();
      if (result.invitationId) result.invitationId = result.invitationId.toString();
      if (result.eventId) result.eventId = result.eventId.toString();
      if (result.ownerId) result.ownerId = result.ownerId.toString();
      delete result._id;
      delete result.__v;
      return result;
    },
  },
});

rsvpSchema.index({ invitationId: 1, createdAt: -1 });
rsvpSchema.index({ ownerId: 1, eventId: 1, createdAt: -1 });

export const Rsvp = mongoose.models.Rsvp || mongoose.model('Rsvp', rsvpSchema);
