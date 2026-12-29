import { Router } from 'express';
import * as mediaController from './media.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { uploadGalleryFile } from '../../middlewares/upload.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import {
  eventIdParamsSchema,
  mediaIdParamsSchema,
  uploadMediaSchema,
  mediaQuerySchema,
  uploadMediaBodySchema,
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

// Flutter contract aliases
const fromQuery = (req, res, next) => { req.params.eventId = req.query.eventId; next(); };
const fromBody = (req, res, next) => { req.params.eventId = req.body.eventId; next(); };
router.get('/media', protect, validate(mediaQuerySchema, 'query'), fromQuery, mediaController.listEventMedia);
router.post('/media', protect, uploadGalleryFile, validate(uploadMediaBodySchema), fromBody, mediaController.uploadEventMedia);
router.get('/media/:mediaId/url', protect, validate(mediaIdParamsSchema, 'params'), mediaController.getMediaDownloadUrl);

export default router;
