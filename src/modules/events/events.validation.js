import Joi from 'joi';
import {
  DEFAULT_EVENT_TEMPLATE_ID,
  EVENT_STATUSES,
  EVENT_TEMPLATE_IDS,
  EVENT_TYPES,
} from '../../utils/common/index.js';

const eventTypeSchema = Joi.string().valid(...EVENT_TYPES);
const statusSchema = Joi.string().valid(...EVENT_STATUSES);
const dateOnlySchema = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value, helpers) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      year < 1950
      || year > 2100
      || date.getUTCFullYear() !== year
      || date.getUTCMonth() !== month - 1
      || date.getUTCDate() !== day
    ) {
      return helpers.error('any.invalid');
    }
    return value;
  })
  .messages({
    'string.pattern.base': 'Date must use YYYY-MM-DD format.',
    'any.invalid': 'Date must be a valid calendar date.',
  });

const optionalText = (max) => Joi.string().trim().max(max).allow('', null);
const optionalUrl = (max) => Joi.string()
  .trim()
  .uri({ scheme: ['http', 'https'] })
  .max(max)
  .allow('', null);
const eventTimeSchema = Joi.string()
  .pattern(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  .allow('', null)
  .messages({ 'string.pattern.base': 'Event time must use HH:mm format.' });
const customEventTypeCreateSchema = Joi.when('eventType', {
  is: 'custom',
  then: Joi.string().trim().min(1).max(40).required().messages({
    'any.required': 'Custom event type is required when eventType is custom.',
    'string.empty': 'Custom event type is required when eventType is custom.',
  }),
  otherwise: optionalText(40).default(null),
});
const customEventTypeUpdateSchema = Joi.when('eventType', {
  is: 'custom',
  then: Joi.string().trim().min(1).max(40).required().messages({
    'any.required': 'Custom event type is required when eventType is custom.',
    'string.empty': 'Custom event type is required when eventType is custom.',
  }),
  otherwise: optionalText(40),
});

const eventFields = {
  title: Joi.string().trim().min(1).max(80),
  eventType: eventTypeSchema,
  customEventType: customEventTypeUpdateSchema,
  description: optionalText(500),
  eventDate: dateOnlySchema,
  eventTime: eventTimeSchema,
  venueName: optionalText(80),
  venueAddress: optionalText(160),
  mapsUrl: optionalUrl(2048),
  hostNames: optionalText(80),
  coverImagePath: optionalUrl(2048),
  templateId: Joi.string().valid(...EVENT_TEMPLATE_IDS),
  status: statusSchema,
};

export const createEventSchema = Joi.object({
  title: eventFields.title.required().messages({
    'string.empty': 'Event title is required.',
    'any.required': 'Event title is required.',
  }),
  eventType: eventTypeSchema.default('wedding'),
  customEventType: customEventTypeCreateSchema,
  description: optionalText(500).default(null),
  eventDate: dateOnlySchema.required().messages({
    'any.required': 'Event date is required.',
  }),
  eventTime: eventTimeSchema.default(null),
  venueName: optionalText(80).default(null),
  venueAddress: optionalText(160).default(null),
  mapsUrl: optionalUrl(2048).default(null),
  hostNames: optionalText(80).default(null),
  coverImagePath: optionalUrl(2048).default(null),
  templateId: Joi.string().valid(...EVENT_TEMPLATE_IDS).default(DEFAULT_EVENT_TEMPLATE_ID),
  status: statusSchema.default('draft'),
});

export const updateEventSchema = Joi.object(eventFields)
  .min(1)
  .messages({ 'object.min': 'Provide at least one event field to update.' });

export const listEventsQuerySchema = Joi.object({
  eventType: eventTypeSchema.optional(),
  status: statusSchema.optional(),
  period: Joi.string().valid('all', 'upcoming', 'past').default('all'),
  search: Joi.string().trim().allow('').default(''),
  fromDate: dateOnlySchema.optional(),
  toDate: dateOnlySchema.optional(),
  timezoneOffsetMinutes: Joi.number().integer().min(-720).max(840).default(0),
  page: Joi.number().integer().min(1).max(1000000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(100),
}).custom((query, helpers) => {
  if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
    return helpers.error('date.range');
  }
  return query;
}).messages({
  'date.range': 'fromDate must be earlier than or equal to toDate.',
});

export const eventIdParamsSchema = Joi.object({
  eventId: Joi.string().hex().length(24).required().messages({
    'string.hex': 'Event ID must be a valid MongoDB ObjectId.',
    'string.length': 'Event ID must be a valid MongoDB ObjectId.',
    'any.required': 'Event ID is required.',
  }),
});
