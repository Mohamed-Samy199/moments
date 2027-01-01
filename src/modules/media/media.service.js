import { randomUUID } from 'node:crypto';
import { DatabaseRepository } from '../../db/database.repository.js';
import { isCloudinaryConfigured } from '../../config/cloudinary.js';
import { Event } from '../../models/Event.model.js';
import { Media } from '../../models/Media.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { deleteCloudinaryAsset, uploadBufferToCloudinary } from '../../utils/cloudinary.js';
import { MAX_MEDIA_ITEMS_PER_EVENT, MEDIA_TYPES } from '../../utils/common/index.js';

const eventRepository = new DatabaseRepository(Event);
const mediaRepository = new DatabaseRepository(Media);
const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/heic',
  'image/heif',
]);
const VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

function mediaTypeFromMime(mimeType) {
  if (IMAGE_MIME_TYPES.has(mimeType)) return 'image';
  if (VIDEO_MIME_TYPES.has(mimeType)) return 'video';
  throw ApiError.badRequest('The uploaded file has an unsupported media type.');
}

function getSafeOriginalFileName(name) {
  const safeName = String(name || 'media-file').split(/[\\/]/).pop().trim();
  return (safeName || 'media-file').slice(0, 255);
}

function toMediaDto(media) {
  return media.toJSON();
}

async function findOwnedEvent(ownerId, eventId) {
  const event = await eventRepository.findOne({ _id: eventId, ownerId });
  if (!event) throw ApiError.notFound('Event not found.');
  return event;
}

async function initializeMediaCounter(ownerId, eventId) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const event = await eventRepository.findOne(
      { _id: eventId, ownerId },
      { lean: true, select: '+mediaCount' },
    );
    if (!event) throw ApiError.notFound('Event not found.');
    if (Number.isInteger(event.mediaCount)) return event.mediaCount;

    const currentCount = await mediaRepository.count({ eventId, ownerId });
    const initialized = await eventRepository.findOneAndUpdate(
      { _id: eventId, ownerId, mediaCount: { $exists: false } },
      { $set: { mediaCount: currentCount } },
    );
    if (initialized) return currentCount;
  }
  throw ApiError.conflict('The Event gallery changed. Please retry the upload.');
}

async function reserveMediaSlot(ownerId, eventId) {
  await initializeMediaCounter(ownerId, eventId);
  const reservedEvent = await eventRepository.findOneAndUpdate(
    {
      _id: eventId,
      ownerId,
      mediaCount: { $lt: MAX_MEDIA_ITEMS_PER_EVENT },
    },
    { $inc: { mediaCount: 1 } },
  );
  if (reservedEvent) return;

  const event = await eventRepository.findOne(
    { _id: eventId, ownerId },
    { lean: true, select: '+mediaCount' },
  );
  if (!event) throw ApiError.notFound('Event not found.');
  throw ApiError.conflict(`An Event can contain at most ${MAX_MEDIA_ITEMS_PER_EVENT} media items.`);
}

async function releaseMediaSlot(ownerId, eventId) {
  await eventRepository.findOneAndUpdate(
    { _id: eventId, ownerId, mediaCount: { $gt: 0 } },
    { $inc: { mediaCount: -1 } },
  );
}

async function deleteCloudinaryAssetOrThrow(publicId, resourceType) {
  const result = await deleteCloudinaryAsset(publicId, resourceType);
  if (!['ok', 'not found'].includes(result?.result)) {
    throw new Error('Cloudinary asset deletion was not confirmed.');
  }
}

export const listEventMedia = async (ownerId, eventId) => {
  await findOwnedEvent(ownerId, eventId);
  const media = await mediaRepository.findMany(
    { eventId, ownerId },
    { sort: { uploadedAt: -1, _id: -1 }, limit: MAX_MEDIA_ITEMS_PER_EVENT },
  );
  return {
    media: media.map(toMediaDto),
    count: media.length,
    maxItems: MAX_MEDIA_ITEMS_PER_EVENT,
  };
};

export const uploadEventMedia = async (ownerId, eventId, file, requestedType) => {
  if (!file?.buffer?.length) throw ApiError.badRequest('A media file is required.');
  if (!isCloudinaryConfigured) {
    throw ApiError.serviceUnavailable('Media storage is not configured.');
  }

  const mediaType = mediaTypeFromMime(file.mimetype);
  if (!MEDIA_TYPES.includes(mediaType) || (requestedType && requestedType !== mediaType)) {
    throw ApiError.badRequest('mediaType does not match the uploaded file.');
  }
  await findOwnedEvent(ownerId, eventId);
  await reserveMediaSlot(ownerId, eventId);

  const resourceType = mediaType === 'video' ? 'video' : 'image';
  let uploaded;
  let persisted = false;
  try {
    uploaded = await uploadBufferToCloudinary(file.buffer, {
      folder: `moments/events/${eventId}/media`,
      resourceType,
      publicId: randomUUID(),
      ...(mediaType === 'image'
        ? { transformation: [{ quality: 'auto', fetch_format: 'auto' }] }
        : {}),
    });
    if (!uploaded?.public_id || !uploaded?.secure_url) {
      throw ApiError.serviceUnavailable('Media storage did not return a usable file URL.');
    }

    const media = await mediaRepository.create({
      eventId,
      ownerId,
      storagePath: uploaded.public_id,
      cloudinaryPublicId: uploaded.public_id,
      mediaType,
      originalFileName: getSafeOriginalFileName(file.originalname),
      uploadedAt: new Date(),
      fileSize: file.size,
      downloadUrl: uploaded.secure_url,
    });
    persisted = true;
    return toMediaDto(media);
  } catch (error) {
    if (uploaded?.public_id && isCloudinaryConfigured) {
      try {
        await deleteCloudinaryAssetOrThrow(uploaded.public_id, resourceType);
      } catch {
        // Preserve the original failure; the orphan can be cleaned up later.
      }
    }
    throw error;
  } finally {
    if (!persisted) await releaseMediaSlot(ownerId, eventId);
  }
};

export const deleteEventMedia = async (ownerId, mediaId) => {
  const media = await mediaRepository.findOne(
    { _id: mediaId, ownerId },
    { select: '+cloudinaryPublicId' },
  );
  if (!media) throw ApiError.notFound('Media item not found.');
  await findOwnedEvent(ownerId, media.eventId);
  if (!isCloudinaryConfigured) {
    throw ApiError.serviceUnavailable('Media storage is not configured.');
  }

  const resourceType = media.mediaType === 'video' ? 'video' : 'image';
  try {
    await deleteCloudinaryAssetOrThrow(media.cloudinaryPublicId, resourceType);
  } catch {
    throw ApiError.serviceUnavailable('The media file could not be removed. Please retry deletion.');
  }

  const deleted = await mediaRepository.findOneAndDelete({
    _id: mediaId,
    ownerId,
    eventId: media.eventId,
  });
  if (!deleted) throw ApiError.conflict('The media item changed during deletion. Please retry.');
  await releaseMediaSlot(ownerId, media.eventId);

  return {
    id: deleted._id.toString(),
    eventId: deleted.eventId.toString(),
    deleted: true,
  };
};

export const getMediaDownloadUrl = async (ownerId, mediaId) => {
  const media = await mediaRepository.findOne({ _id: mediaId, ownerId });
  if (!media) throw ApiError.notFound('Media item not found.');
  return { downloadUrl: media.downloadUrl || null };
};
