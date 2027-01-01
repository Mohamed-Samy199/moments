import Joi from 'joi';
import { MEDIA_TYPES } from '../../utils/common/index.js';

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

export const mediaIdParamsSchema = Joi.object({
  mediaId: objectIdSchema('Media ID'),
});

export const uploadMediaSchema = Joi.object({
  mediaType: Joi.string().valid(...MEDIA_TYPES).optional(),
  eventId: Joi.string().hex().length(24).optional(),
  ownerId: Joi.string().optional(),
  fileName: Joi.string().max(255).optional(),
});
export const mediaQuerySchema = Joi.object({ eventId: objectIdSchema('Event ID'), ownerId: Joi.string().optional() });
export const uploadMediaBodySchema = Joi.object({ eventId: objectIdSchema('Event ID'), ownerId: Joi.string().optional(), fileName: Joi.string().max(255).optional(), mediaType: Joi.string().valid(...MEDIA_TYPES).optional() });
