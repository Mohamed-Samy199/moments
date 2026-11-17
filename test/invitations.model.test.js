import test from 'node:test';
import assert from 'node:assert/strict';
import { Invitation } from '../src/models/Invitation.model.js';

test('invitation JSON exposes the Flutter fields with string IDs', () => {
  const invitation = new Invitation({
    eventId: '507f1f77bcf86cd799439011',
    ownerId: '507f191e810c19729de860ea',
    publicSlug: 'a1b2c3d4e5f6',
    templateId: 'elegant_romantic',
  });

  const value = invitation.toJSON();
  assert.equal(value.id, invitation._id.toString());
  assert.equal(value.eventId, '507f1f77bcf86cd799439011');
  assert.equal(value.ownerId, '507f191e810c19729de860ea');
  assert.equal(value.publicSlug, 'a1b2c3d4e5f6');
  assert.equal(value.isPublished, false);
  assert.equal(value.templateId, 'elegant_romantic');
  assert.equal('_id' in value, false);
  assert.equal('__v' in value, false);
});

test('invitation enforces one invitation per event and unique public slugs', () => {
  const indexes = Invitation.schema.indexes();
  assert.ok(indexes.some(([fields, options]) => fields.eventId === 1 && options.unique === true));
  assert.ok(indexes.some(([fields, options]) => fields.publicSlug === 1 && options.unique === true));
});
