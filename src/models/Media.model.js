import mongoose from 'mongoose';
import { MEDIA_TYPES } from '../utils/common/index.js';

const mediaSchema = new mongoose.Schema({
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
  storagePath: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255,
  },
  cloudinaryPublicId: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255,
    select: false,
  },
  mediaType: {
    type: String,
    enum: MEDIA_TYPES,
    required: true,
  },
  originalFileName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255,
  },
  fileSize: {
    type: Number,
    min: 0,
    default: null,
  },
  downloadUrl: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2048,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
    required: true,
    index: true,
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
      delete result.cloudinaryPublicId;
      delete result.createdAt;
      delete result.updatedAt;
      return result;
    },
  },
});

mediaSchema.index({ eventId: 1, ownerId: 1, uploadedAt: -1, _id: -1 });

export const Media = mongoose.models.Media || mongoose.model('Media', mediaSchema);
