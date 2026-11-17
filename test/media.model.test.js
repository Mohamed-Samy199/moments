import test from 'node:test';
import assert from 'node:assert/strict';
import { Media } from '../src/models/Media.model.js';

test('Media JSON maps Cloudinary storage and IDs to the Flutter MediaItem contract', () => {
  const media = new Media({
    eventId: '507f1f77bcf86cd799439011',
    ownerId: '507f191e810c19729de860ea',
    storagePath: 'moments/events/event-id/media/file-id',
    cloudinaryPublicId: 'moments/events/event-id/media/file-id',
    mediaType: 'image',
    originalFileName: 'family-photo.jpg',
    uploadedAt: new Date('2026-11-17T10:00:00.000Z'),
    fileSize: 1024,
    downloadUrl: 'https://res.cloudinary.com/demo/image/upload/file.jpg',
  });

  const value = media.toJSON();
  assert.equal(value.id, media._id.toString());
  assert.equal(value.eventId, '507f1f77bcf86cd799439011');
  assert.equal(value.ownerId, '507f191e810c19729de860ea');
  assert.equal(value.storagePath, 'moments/events/event-id/media/file-id');
  assert.equal(value.mediaType, 'image');
  assert.equal(value.originalFileName, 'family-photo.jpg');
  assert.equal(value.uploadedAt.toISOString(), '2026-11-17T10:00:00.000Z');
  assert.equal(value.fileSize, 1024);
  assert.equal(value.downloadUrl, 'https://res.cloudinary.com/demo/image/upload/file.jpg');
  assert.equal('cloudinaryPublicId' in value, false);
  assert.equal('_id' in value, false);
  assert.equal('__v' in value, false);
});

test('Media model accepts only image and video media types', () => {
  const media = new Media({
    eventId: '507f1f77bcf86cd799439011',
    ownerId: '507f191e810c19729de860ea',
    storagePath: 'id',
    cloudinaryPublicId: 'id',
    mediaType: 'audio',
    originalFileName: 'audio.mp3',
    downloadUrl: 'https://example.com/audio.mp3',
  });
  assert.ok(media.validateSync().errors.mediaType);
});
