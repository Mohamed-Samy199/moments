import { Router } from 'express';
import * as invitationsController from './invitations.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import {
  ensureInvitationSchema,
  eventIdParamsSchema,
  invitationIdParamsSchema,
  publicSlugParamsSchema,
} from './invitations.validation.js';

const router = Router();

router.get(
  '/events/:eventId/invitation',
  protect,
  validate(eventIdParamsSchema, 'params'),
  invitationsController.getInvitationForEvent,
);
router.put(
  '/events/:eventId/invitation',
  protect,
  validate(eventIdParamsSchema, 'params'),
  validate(ensureInvitationSchema),
  invitationsController.ensureInvitationForEvent,
);
router.delete(
  '/events/:eventId/invitation',
  protect,
  validate(eventIdParamsSchema, 'params'),
  invitationsController.deleteInvitationForEvent,
);
router.patch(
  '/invitations/:invitationId/publish',
  protect,
  validate(invitationIdParamsSchema, 'params'),
  invitationsController.publishInvitation,
);
router.patch(
  '/invitations/:invitationId/unpublish',
  protect,
  validate(invitationIdParamsSchema, 'params'),
  invitationsController.unpublishInvitation,
);
router.get(
  '/public/invitations/:publicSlug',
  validate(publicSlugParamsSchema, 'params'),
  invitationsController.getPublishedInvitationBySlug,
);

export default router;
