import mongoose from 'mongoose';
import { EVENT_TEMPLATE_IDS, DEFAULT_EVENT_TEMPLATE_ID } from '../utils/common/index.js';

const invitationSchema = new mongoose.Schema({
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
  publicSlug: {
    type: String,
    required: true,
    trim: true,
    minlength: 8,
    maxlength: 64,
  },
  isPublished: {
    type: Boolean,
    default: false,
  },
  templateId: {
    type: String,
    enum: EVENT_TEMPLATE_IDS,
    default: DEFAULT_EVENT_TEMPLATE_ID,
    required: true,
  },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      result.id = result._id.toString();
      if (result.eventId) result.eventId = result.eventId.toString();
      if (result.ownerId) result.ownerId = result.ownerId.toString();
      delete result._id;
      delete result.__v;
      return result;
    },
  },
});

invitationSchema.index({ eventId: 1 }, { unique: true });
invitationSchema.index({ publicSlug: 1 }, { unique: true });

export const Invitation = mongoose.models.Invitation
  || mongoose.model('Invitation', invitationSchema);
