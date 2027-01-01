import { Router } from 'express';
import * as eventsController from './events.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { uploadEventCover } from '../../middlewares/upload.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import {
  createEventSchema,
  eventIdParamsSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from './events.validation.js';

const router = Router();

router.use(protect);

router.get('/', validate(listEventsQuerySchema, 'query'), eventsController.listOwnerEvents);
router.post('/', validate(createEventSchema), eventsController.createEvent);
router.post(
  '/:eventId/cover',
  validate(eventIdParamsSchema, 'params'),
  uploadEventCover,
  eventsController.uploadEventCover,
);
router.get('/:eventId', validate(eventIdParamsSchema, 'params'), eventsController.getEventById);
router.put('/:eventId', validate(eventIdParamsSchema, 'params'), validate(updateEventSchema), eventsController.updateEvent);
router.patch(
  '/:eventId',
  validate(eventIdParamsSchema, 'params'),
  validate(updateEventSchema),
  eventsController.updateEvent,
);
router.delete('/:eventId', validate(eventIdParamsSchema, 'params'), eventsController.deleteEvent);

export default router;
