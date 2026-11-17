import test from 'node:test';
import assert from 'node:assert/strict';
import { Event } from '../src/models/Event.model.js';

test('event JSON returns date-only and omits internal storage and gallery counter fields', () => {
  const event = new Event({
    ownerId: '507f1f77bcf86cd799439011',
    title: 'Test Event',
    eventType: 'wedding',
    eventDate: new Date('2026-12-15T12:00:00.000Z'),
    coverImagePublicId: 'private-cloudinary-id',
    mediaCount: 3,
  });

  const safeEvent = event.toJSON();
  assert.equal(safeEvent.eventDate, '2026-12-15');
  assert.equal(safeEvent.ownerId, '507f1f77bcf86cd799439011');
  assert.equal('coverImagePublicId' in safeEvent, false);
  assert.equal('mediaCount' in safeEvent, false);
});
