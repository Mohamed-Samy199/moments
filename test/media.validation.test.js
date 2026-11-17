import test from 'node:test';
import assert from 'node:assert/strict';
import {
  eventIdParamsSchema,
  mediaIdParamsSchema,
  uploadMediaSchema,
} from '../src/modules/media/media.validation.js';

test('Media routes require valid MongoDB Event and Media IDs', () => {
  assert.equal(eventIdParamsSchema.validate({ eventId: '507f1f77bcf86cd799439011' }).error, undefined);
  assert.equal(mediaIdParamsSchema.validate({ mediaId: '507f1f77bcf86cd799439011' }).error, undefined);
  assert.ok(eventIdParamsSchema.validate({ eventId: 'firebase-id' }).error);
  assert.ok(mediaIdParamsSchema.validate({ mediaId: 'not-an-id' }).error);
});

test('Media upload accepts optional image/video type and rejects unsupported values', () => {
  assert.equal(uploadMediaSchema.validate({}).error, undefined);
  assert.equal(uploadMediaSchema.validate({ mediaType: 'image' }).error, undefined);
  assert.equal(uploadMediaSchema.validate({ mediaType: 'video' }).error, undefined);
  assert.ok(uploadMediaSchema.validate({ mediaType: 'audio' }).error);
});
