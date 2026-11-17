import { Router } from 'express';
import * as mediaController from './media.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { uploadGalleryFile } from '../../middlewares/upload.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import {
  eventIdParamsSchema,
  mediaIdParamsSchema,
  uploadMediaSchema,
} from './media.validation.js';

const router = Router();

router.get(
  '/events/:eventId/media',
  protect,
  validate(eventIdParamsSchema, 'params'),
  mediaController.listEventMedia,
);
router.post(
  '/events/:eventId/media',
  protect,
  validate(eventIdParamsSchema, 'params'),
  uploadGalleryFile,
  validate(uploadMediaSchema),
  mediaController.uploadEventMedia,
);
router.delete(
  '/media/:mediaId',
  protect,
  validate(mediaIdParamsSchema, 'params'),
  mediaController.deleteEventMedia,
);

export default router;
