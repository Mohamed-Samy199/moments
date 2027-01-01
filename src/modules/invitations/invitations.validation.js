import Joi from 'joi';
import { EVENT_TEMPLATE_IDS, RSVP_STATUSES } from '../../utils/common/index.js';

const objectIdSchema = (label) => Joi.string()
  .hex()
  .length(24)
  .required()
  .messages({
    'string.hex': `${label} must be a valid MongoDB ObjectId.`,
    'string.length': `${label} must be a valid MongoDB ObjectId.`,
    'any.required': `${label} is required.`,
  });

export const eventIdParamsSchema = Joi.object({
  eventId: objectIdSchema('Event ID'),
});

export const invitationIdParamsSchema = Joi.object({
  invitationId: objectIdSchema('Invitation ID'),
});

export const publicSlugParamsSchema = Joi.object({
  publicSlug: Joi.string()
    .pattern(/^[a-zA-Z0-9-]{8,64}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invitation slug must contain 8 to 64 letters, numbers, or hyphens.',
      'any.required': 'Invitation slug is required.',
    }),
});

export const ensureInvitationSchema = Joi.object({
  templateId: Joi.string().valid(...EVENT_TEMPLATE_IDS),
});

export const createRsvpSchema = Joi.object({
  guestName: Joi.string().trim().min(1).max(100).required().messages({
    'string.empty': 'Guest name is required.',
    'any.required': 'Guest name is required.',
    'string.max': 'Guest name is too long.',
  }),
  status: Joi.string().valid(...RSVP_STATUSES).default('attending').messages({
    'any.only': 'Status must be attending, declined, or maybe.',
  }),
  guestsCount: Joi.number().integer().min(1).max(20).default(1).messages({
    'number.base': 'Guests count must be a number.',
    'number.integer': 'Guests count must be a whole number.',
    'number.min': 'Guests count must be at least 1.',
    'number.max': 'Guests count must not exceed 20.',
  }),
  phone: Joi.string()
    .trim()
    .max(30)
    .pattern(/^[+()\-.\s\d]+$/)
    .allow('')
    .messages({
      'string.pattern.base': 'Enter a valid phone number.',
      'string.max': 'Phone number is too long.',
    }),
  message: Joi.string().trim().max(500).allow('').messages({
    'string.max': 'Message is too long.',
  }),
});

export const invitationQuerySchema = Joi.object({ eventId: objectIdSchema('Event ID') });
export const createInvitationSchema = Joi.object({ eventId: objectIdSchema('Event ID'), ownerId: Joi.string().optional(), templateId: Joi.string().valid(...EVENT_TEMPLATE_IDS) });
