import Joi from 'joi';
import { EVENT_TEMPLATE_IDS } from '../../utils/common/index.js';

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

export const invitationQuerySchema = Joi.object({ eventId: objectIdSchema('Event ID') });
export const createInvitationSchema = Joi.object({ eventId: objectIdSchema('Event ID'), ownerId: Joi.string().optional(), templateId: Joi.string().valid(...EVENT_TEMPLATE_IDS) });
