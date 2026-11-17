import test from 'node:test';
import assert from 'node:assert/strict';
import validate from '../src/middlewares/validate.middleware.js';
import {
  ensureInvitationSchema,
  eventIdParamsSchema,
  invitationIdParamsSchema,
  publicSlugParamsSchema,
} from '../src/modules/invitations/invitations.validation.js';

test('invitation owner routes require MongoDB ObjectIds', () => {
  assert.equal(eventIdParamsSchema.validate({ eventId: '507f1f77bcf86cd799439011' }).error, undefined);
  assert.equal(invitationIdParamsSchema.validate({ invitationId: '507f1f77bcf86cd799439011' }).error, undefined);
  assert.ok(eventIdParamsSchema.validate({ eventId: 'firebase-document-id' }).error);
  assert.ok(invitationIdParamsSchema.validate({ invitationId: 'not-an-id' }).error);
});

test('public slug accepts URL-safe values and rejects invalid input', () => {
  assert.equal(publicSlugParamsSchema.validate({ publicSlug: 'a1b2c3d4e5f6' }).error, undefined);
  assert.equal(publicSlugParamsSchema.validate({ publicSlug: 'old-uuid-slug' }).error, undefined);
  assert.ok(publicSlugParamsSchema.validate({ publicSlug: 'short' }).error);
  assert.ok(publicSlugParamsSchema.validate({ publicSlug: 'slug/with/slashes' }).error);
});

test('ensure invitation accepts only configured Event template IDs', () => {
  assert.equal(ensureInvitationSchema.validate({ templateId: 'elegant_romantic' }).error, undefined);
  assert.equal(ensureInvitationSchema.validate({}).error, undefined);
  assert.ok(ensureInvitationSchema.validate({ templateId: 'unknown_template' }).error);
});

test('optional ensure body defaults to an empty object and strips ownerId', () => {
  const emptyRequest = { body: undefined };
  let emptyError;
  validate(ensureInvitationSchema)(emptyRequest, {}, (error) => { emptyError = error; });
  assert.equal(emptyError, undefined);
  assert.deepEqual(emptyRequest.body, {});

  const request = { body: { templateId: 'elegant_romantic', ownerId: 'untrusted' } };
  let requestError;
  validate(ensureInvitationSchema)(request, {}, (error) => { requestError = error; });
  assert.equal(requestError, undefined);
  assert.deepEqual(request.body, { templateId: 'elegant_romantic' });
});
