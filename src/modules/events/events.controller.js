import * as eventsService from './events.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const createEvent = asyncHandler(async (req, res) => {
  const event = await eventsService.createEvent(req.auth.userId, req.body);
  return ApiResponse.created(res, 'Event created successfully.', { event });
});

export const listOwnerEvents = asyncHandler(async (req, res) => {
  const result = await eventsService.listOwnerEvents(req.auth.userId, req.query);
  return ApiResponse.ok(res, 'Events fetched successfully.', result);
});

export const getEventById = asyncHandler(async (req, res) => {
  const event = await eventsService.getEventById(req.auth.userId, req.params.eventId);
  return ApiResponse.ok(res, 'Event fetched successfully.', { event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventsService.updateEvent(
    req.auth.userId,
    req.params.eventId,
    req.body,
  );
  return ApiResponse.ok(res, 'Event updated successfully.', { event });
});

export const uploadEventCover = asyncHandler(async (req, res) => {
  const event = await eventsService.uploadEventCover(
    req.auth.userId,
    req.params.eventId,
    req.file,
  );
  return ApiResponse.ok(res, 'Event cover uploaded successfully.', { event });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const result = await eventsService.deleteEvent(req.auth.userId, req.params.eventId);
  return ApiResponse.ok(res, 'Event and its related invitation and media deleted successfully.', result);
});
