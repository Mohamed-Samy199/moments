import { Router } from 'express';
import * as invitationsController from './invitations.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { rsvpLimiter } from '../../middlewares/rateLimit.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import {
  ensureInvitationSchema,
  eventIdParamsSchema,
  invitationIdParamsSchema,
  publicSlugParamsSchema,
  invitationQuerySchema,
  createInvitationSchema,
  createRsvpSchema,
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
router.post(
  '/public/invitations/:publicSlug/rsvps',
  rsvpLimiter,
  validate(publicSlugParamsSchema, 'params'),
  validate(createRsvpSchema),
  invitationsController.createPublicRsvp,
);
router.get(
  '/events/:eventId/rsvps',
  protect,
  validate(eventIdParamsSchema, 'params'),
  invitationsController.listRsvpsForEvent,
);

// Flutter contract aliases (BACKEND_API_DOCUMENTATION.txt)
const fromQuery = (req, res, next) => { req.params.eventId = req.query.eventId; next(); };
const fromBody = (req, res, next) => { req.params.eventId = req.body.eventId; next(); };
router.get('/invitations', protect, validate(invitationQuerySchema, 'query'), fromQuery, invitationsController.getInvitationForEvent);
router.post('/invitations', protect, validate(createInvitationSchema), fromBody, invitationsController.ensureInvitationForEvent);
router.delete('/invitations', protect, validate(invitationQuerySchema, 'query'), fromQuery, invitationsController.deleteInvitationForEvent);
router.post('/invitations/:invitationId/publish', protect, validate(invitationIdParamsSchema, 'params'), invitationsController.publishInvitation);
router.post('/invitations/:invitationId/unpublish', protect, validate(invitationIdParamsSchema, 'params'), invitationsController.unpublishInvitation);

export default router;
