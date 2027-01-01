import { DatabaseRepository } from '../../db/database.repository.js';
import { isCloudinaryConfigured } from '../../config/cloudinary.js';
import { Event } from '../../models/Event.model.js';
import { Invitation } from '../../models/Invitation.model.js';
import { Media } from '../../models/Media.model.js';
import { Rsvp } from '../../models/Rsvp.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { deleteCloudinaryAsset, uploadBufferToCloudinary } from '../../utils/cloudinary.js';

const eventRepository = new DatabaseRepository(Event);
const invitationRepository = new DatabaseRepository(Invitation);
const mediaRepository = new DatabaseRepository(Media);
const rsvpRepository = new DatabaseRepository(Rsvp);
const OPTIONAL_TEXT_FIELDS = [
  'customEventType',
  'description',
  'eventTime',
  'venueName',
  'venueAddress',
  'mapsUrl',
  'hostNames',
  'coverImagePath',
];
const SEARCHABLE_FIELDS = [
  'title',
  'eventType',
  'customEventType',
  'description',
  'venueName',
  'venueAddress',
  'hostNames',
];
const EVENT_TYPE_LABELS = {
  birthday: 'عيد ميلاد',
  engagement: 'خطوبة',
  wedding: 'زفاف',
  anniversary: 'عيد زواج',
  graduation: 'تخرج',
  babyShower: 'استقبال مولود',
  familyGathering: 'لمة عائلية',
  custom: 'مناسبة مخصصة',
};
const PAGE_SIZE_DEFAULT = 100;

function toStoredEventDate(dateOnly) {
  const [year, month, day] = dateOnly.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function nextStoredEventDate(dateOnly) {
  const nextDate = toStoredEventDate(dateOnly);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  return nextDate;
}

function utcStartOfToday(timezoneOffsetMinutes = 0) {
  const offsetMilliseconds = timezoneOffsetMinutes * 60_000;
  const localNow = new Date(Date.now() + offsetMilliseconds);
  const localMidnight = Date.UTC(
    localNow.getUTCFullYear(),
    localNow.getUTCMonth(),
    localNow.getUTCDate(),
  );
  return new Date(localMidnight - offsetMilliseconds);
}

function normalizeEventInput(input) {
  const normalized = { ...input };
  for (const field of OPTIONAL_TEXT_FIELDS) {
    if (typeof normalized[field] === 'string' && normalized[field].trim() === '') {
      normalized[field] = null;
    }
  }
  if (typeof normalized.eventDate === 'string') {
    normalized.eventDate = toStoredEventDate(normalized.eventDate);
  }
  return normalized;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findOwnedActiveEvent(ownerId, eventId) {
  const event = await eventRepository.findOne({
    _id: eventId,
    ownerId,
  });
  if (!event) throw ApiError.notFound('Event not found.');
  return event;
}

function buildEventFilter(ownerId, query) {
  const filter = {
    ownerId,
  };
  if (query.eventType) filter.eventType = query.eventType;
  if (query.status) filter.status = query.status;

  const dateFilter = {};
  if (query.fromDate) dateFilter.$gte = toStoredEventDate(query.fromDate);
  if (query.toDate) dateFilter.$lt = nextStoredEventDate(query.toDate);

  if (query.period === 'upcoming') {
    const todayStart = utcStartOfToday(query.timezoneOffsetMinutes ?? 0);
    if (!dateFilter.$gte || dateFilter.$gte < todayStart) dateFilter.$gte = todayStart;
  } else if (query.period === 'past') {
    const todayStart = utcStartOfToday(query.timezoneOffsetMinutes ?? 0);
    if (!dateFilter.$lt || dateFilter.$lt > todayStart) dateFilter.$lt = todayStart;
  }

  if (Object.keys(dateFilter).length > 0) filter.eventDate = dateFilter;

  if (query.search) {
    const expression = new RegExp(escapeRegExp(query.search), 'i');
    const localizedEventTypes = Object.entries(EVENT_TYPE_LABELS)
      .filter(([, label]) => label.toLowerCase().includes(query.search.toLowerCase()))
      .map(([eventType]) => ({ eventType }));
    filter.$or = [
      ...SEARCHABLE_FIELDS.map((field) => ({ [field]: expression })),
      ...localizedEventTypes,
    ];
  }

  return filter;
}

export const createEvent = async (ownerId, eventData) => {
  const event = await eventRepository.create({
    ...normalizeEventInput(eventData),
    ownerId,
  });
  return event.toJSON();
};

export const listOwnerEvents = async (ownerId, query) => {
  const filter = buildEventFilter(ownerId, query);
  const page = query.page ?? 1;
  const limit = query.limit ?? PAGE_SIZE_DEFAULT;
  const sort = query.period === 'past'
    ? { eventDate: -1, updatedAt: -1 }
    : { eventDate: 1, updatedAt: -1 };

  const [events, total] = await Promise.all([
    eventRepository.findMany(filter, {
      sort,
      skip: (page - 1) * limit,
      limit,
    }),
    eventRepository.count(filter),
  ]);

  return {
    events: events.map((event) => event.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getEventById = async (ownerId, eventId) => {
  const event = await findOwnedActiveEvent(ownerId, eventId);
  return event.toJSON();
};

export const updateEvent = async (ownerId, eventId, eventData) => {
  const updates = normalizeEventInput(eventData);
  const eventFilter = {
    _id: eventId,
    ownerId,
  };
  const currentEvent = await eventRepository.findOne(eventFilter);
  if (!currentEvent) throw ApiError.notFound('Event not found.');

  const resultingType = updates.eventType ?? currentEvent.eventType;
  const resultingCustomType = Object.hasOwn(updates, 'customEventType')
    ? updates.customEventType
    : currentEvent.customEventType;
  if (resultingType === 'custom' && !resultingCustomType) {
    throw ApiError.badRequest('A custom event must include customEventType.');
  }
  if (resultingType !== 'custom') updates.customEventType = null;

  const event = await eventRepository.findOneAndUpdate(
    {
      ...eventFilter,
      eventType: currentEvent.eventType,
      customEventType: currentEvent.customEventType,
      updatedAt: currentEvent.updatedAt,
    },
    { $set: updates },
  );
  if (!event) throw ApiError.conflict('The event changed during this update. Reload and try again.');
  return event.toJSON();
};

export const uploadEventCover = async (ownerId, eventId, file) => {
  if (!file?.buffer?.length) throw ApiError.badRequest('A cover image file is required.');
  if (!isCloudinaryConfigured) {
    throw ApiError.serviceUnavailable('Cover image storage is not configured.');
  }
  const currentEvent = await findOwnedActiveEvent(ownerId, eventId);
  const uploaded = await uploadBufferToCloudinary(file.buffer, {
    folder: `moments/events/${eventId}/cover`,
    resourceType: 'image',
    transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
  });
  if (!uploaded?.public_id || !uploaded?.secure_url) {
    if (uploaded?.public_id) {
      try {
        await deleteCloudinaryAsset(uploaded.public_id, 'image');
      } catch {
        // Preserve the API error; the partial upload can be cleaned up later.
      }
    }
    throw ApiError.serviceUnavailable('Cover image storage did not return a usable file URL.');
  }

  let updatedEvent;
  try {
    updatedEvent = await eventRepository.findOneAndUpdate(
      {
        _id: eventId,
        ownerId,
        updatedAt: currentEvent.updatedAt,
      },
      {
        $set: {
          coverImagePath: uploaded.secure_url,
          coverImagePublicId: uploaded.public_id,
        },
      },
    );
    if (!updatedEvent) {
      throw ApiError.conflict('The event changed during cover upload. Reload and try again.');
    }
  } catch (error) {
    try {
      await deleteCloudinaryAsset(uploaded.public_id, 'image');
    } catch {
      // Preserve the original database error; the orphaned upload can be cleaned up later.
    }
    throw error;
  }

  if (currentEvent.coverImagePublicId && currentEvent.coverImagePublicId !== uploaded.public_id) {
    try {
      await deleteCloudinaryAsset(currentEvent.coverImagePublicId, 'image');
    } catch {
      // The new cover is already stored; a failed old-asset cleanup does not invalidate it.
    }
  }
  return updatedEvent.toJSON();
};

export const deleteEvent = async (ownerId, eventId) => {
  const event = await findOwnedActiveEvent(ownerId, eventId);
  const mediaItems = await mediaRepository.findMany(
    { eventId, ownerId },
    { select: '+cloudinaryPublicId' },
  );
  const cloudinaryAssets = [
    ...(event.coverImagePublicId ? [{ publicId: event.coverImagePublicId, resourceType: 'image' }] : []),
    ...mediaItems.map((item) => ({
      publicId: item.cloudinaryPublicId,
      resourceType: item.mediaType === 'video' ? 'video' : 'image',
    })),
  ];

  if (cloudinaryAssets.length > 0 && !isCloudinaryConfigured) {
    throw ApiError.serviceUnavailable('Cloudinary must be configured before deleting this Event and its files.');
  }
  try {
    await Promise.all(cloudinaryAssets.map(async ({ publicId, resourceType }) => {
      const result = await deleteCloudinaryAsset(publicId, resourceType);
      if (!['ok', 'not found'].includes(result?.result)) {
        throw new Error('Cloudinary asset deletion was not confirmed.');
      }
    }));
  } catch {
    throw ApiError.serviceUnavailable('Related Cloudinary files could not be removed. Please retry Event deletion.');
  }

  if (mediaItems.length > 0) {
    await mediaRepository.deleteMany({ eventId, ownerId });
  }

  const deletedRsvps = await rsvpRepository.deleteMany({ eventId, ownerId });
  const deletedInvitation = await invitationRepository.findOneAndDelete({ eventId, ownerId });
  const deletedEvent = await eventRepository.findOneAndDelete({
    _id: eventId,
    ownerId,
  });
  if (!deletedEvent) throw ApiError.conflict('The event changed during deletion. Please retry.');

  return {
    eventId: deletedEvent._id.toString(),
    deletedCoverImage: Boolean(event.coverImagePublicId),
    deletedInvitation: Boolean(deletedInvitation),
    deletedMediaCount: mediaItems.length,
    deletedRsvpCount: deletedRsvps.deletedCount ?? 0,
  };
};
