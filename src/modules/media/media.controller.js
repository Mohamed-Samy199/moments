import * as mediaService from './media.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const listEventMedia = asyncHandler(async (req, res) => {
  const result = await mediaService.listEventMedia(req.auth.userId, req.params.eventId);
  return ApiResponse.ok(res, 'Event media fetched successfully.', result);
});

export const uploadEventMedia = asyncHandler(async (req, res) => {
  const media = await mediaService.uploadEventMedia(
    req.auth.userId,
    req.params.eventId,
    req.file,
    req.body.mediaType,
  );
  return ApiResponse.created(res, 'Media uploaded successfully.', { media });
});

export const deleteEventMedia = asyncHandler(async (req, res) => {
  const result = await mediaService.deleteEventMedia(req.auth.userId, req.params.mediaId);
  return ApiResponse.ok(res, 'Media deleted successfully.', result);
});

export const getMediaDownloadUrl = asyncHandler(async (req, res) => {
  const result = await mediaService.getMediaDownloadUrl(req.auth.userId, req.params.mediaId);
  return ApiResponse.ok(res, 'Media download URL fetched successfully.', result);
});
