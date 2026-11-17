import { randomBytes } from 'node:crypto';
import { DatabaseRepository } from '../../db/database.repository.js';
import { Event } from '../../models/Event.model.js';
import { Invitation } from '../../models/Invitation.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { DEFAULT_EVENT_TEMPLATE_ID } from '../../utils/common/index.js';

const eventRepository = new DatabaseRepository(Event);
const invitationRepository = new DatabaseRepository(Invitation);
const PUBLIC_EVENT_FIELDS = [
  'id',
  'title',
  'eventType',
  'customEventType',
  'description',
  'eventDate',
  'eventTime',
  'venueName',
  'venueAddress',
  'mapsUrl',
  'hostNames',
  'coverImagePath',
  'templateId',
];

function createPublicSlug() {
  return randomBytes(6).toString('hex');
}

async function findOwnedEvent(ownerId, eventId) {
  const event = await eventRepository.findOne({ _id: eventId, ownerId });
  if (!event) throw ApiError.notFound('Event not found.');
  return event;
}

export const getInvitationForEvent = async (ownerId, eventId) => {
  await findOwnedEvent(ownerId, eventId);
  const invitation = await invitationRepository.findOne({ eventId, ownerId });
  return invitation ? invitation.toJSON() : null;
};

export const ensureInvitationForEvent = async (ownerId, eventId, requestedTemplateId) => {
  const event = await findOwnedEvent(ownerId, eventId);
  const existing = await invitationRepository.findOne({ eventId, ownerId });
  if (existing) return { invitation: existing.toJSON(), created: false };

  const templateId = requestedTemplateId || event.templateId || DEFAULT_EVENT_TEMPLATE_ID;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const invitation = await invitationRepository.create({
        eventId,
        ownerId,
        publicSlug: createPublicSlug(),
        isPublished: false,
        templateId,
      });
      return { invitation: invitation.toJSON(), created: true };
    } catch (error) {
      if (error.code !== 11000) throw error;
      const racedInvitation = await invitationRepository.findOne({ eventId, ownerId });
      if (racedInvitation) return { invitation: racedInvitation.toJSON(), created: false };
    }
  }

  throw ApiError.conflict('Could not create a unique invitation slug. Please try again.');
};

async function updatePublication(ownerId, invitationId, isPublished) {
  const invitation = await invitationRepository.findOne({ _id: invitationId, ownerId });
  if (!invitation) throw ApiError.notFound('Invitation not found.');
  await findOwnedEvent(ownerId, invitation.eventId);

  const updated = await invitationRepository.findOneAndUpdate(
    { _id: invitationId, ownerId, eventId: invitation.eventId },
    { $set: { isPublished } },
  );
  if (!updated) throw ApiError.notFound('Invitation not found.');
  return updated.toJSON();
}

export const publishInvitation = (ownerId, invitationId) => (
  updatePublication(ownerId, invitationId, true)
);

export const unpublishInvitation = (ownerId, invitationId) => (
  updatePublication(ownerId, invitationId, false)
);

export const deleteInvitationForEvent = async (ownerId, eventId) => {
  await findOwnedEvent(ownerId, eventId);
  const deleted = await invitationRepository.findOneAndDelete({ eventId, ownerId });
  return { eventId, deleted: Boolean(deleted) };
};

export const getPublishedInvitationBySlug = async (publicSlug) => {
  const invitation = await invitationRepository.findOne({ publicSlug, isPublished: true });
  if (!invitation) throw ApiError.notFound('Published invitation not found.');

  const event = await eventRepository.findById(invitation.eventId);
  if (!event) throw ApiError.notFound('Published invitation not found.');

  const eventData = event.toJSON();
  const publicEvent = Object.fromEntries(
    PUBLIC_EVENT_FIELDS
      .filter((field) => eventData[field] !== undefined)
      .map((field) => [field, eventData[field]]),
  );
  const invitationData = invitation.toJSON();
  delete invitationData.ownerId;

  return { invitation: invitationData, event: publicEvent };
};
