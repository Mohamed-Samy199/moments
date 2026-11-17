import * as invitationsService from './invitations.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const getInvitationForEvent = asyncHandler(async (req, res) => {
  const invitation = await invitationsService.getInvitationForEvent(
    req.auth.userId,
    req.params.eventId,
  );
  return ApiResponse.ok(res, 'Invitation fetched successfully.', { invitation });
});

export const ensureInvitationForEvent = asyncHandler(async (req, res) => {
  const result = await invitationsService.ensureInvitationForEvent(
    req.auth.userId,
    req.params.eventId,
    req.body.templateId,
  );
  if (result.created) {
    return ApiResponse.created(res, 'Invitation created successfully.', {
      invitation: result.invitation,
    });
  }
  return ApiResponse.ok(res, 'Invitation is ready.', { invitation: result.invitation });
});

export const publishInvitation = asyncHandler(async (req, res) => {
  const invitation = await invitationsService.publishInvitation(
    req.auth.userId,
    req.params.invitationId,
  );
  return ApiResponse.ok(res, 'Invitation published successfully.', { invitation });
});

export const unpublishInvitation = asyncHandler(async (req, res) => {
  const invitation = await invitationsService.unpublishInvitation(
    req.auth.userId,
    req.params.invitationId,
  );
  return ApiResponse.ok(res, 'Invitation unpublished successfully.', { invitation });
});

export const deleteInvitationForEvent = asyncHandler(async (req, res) => {
  const result = await invitationsService.deleteInvitationForEvent(
    req.auth.userId,
    req.params.eventId,
  );
  return ApiResponse.ok(res, 'Invitation deleted successfully.', result);
});

export const getPublishedInvitationBySlug = asyncHandler(async (req, res) => {
  const result = await invitationsService.getPublishedInvitationBySlug(req.params.publicSlug);
  return ApiResponse.ok(res, 'Published invitation fetched successfully.', result);
});
