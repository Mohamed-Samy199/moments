import test from 'node:test';
import assert from 'node:assert/strict';
import { Event } from '../src/models/Event.model.js';
import { Invitation } from '../src/models/Invitation.model.js';
import { Media } from '../src/models/Media.model.js';
import { Rsvp } from '../src/models/Rsvp.model.js';
import { User } from '../src/models/User.model.js';
import * as authService from '../src/modules/auth/auth.service.js';
import * as invitationsService from '../src/modules/invitations/invitations.service.js';

// No MongoDB in the test environment: stub the Mongoose model statics the
// repositories call, with a chainable query stand-in.
const query = (value) => ({
  exec: async () => value,
  select() { return this; },
  sort() { return this; },
  lean() { return this; },
  populate() { return this; },
  skip() { return this; },
  limit() { return this; },
});

async function withStubs(stubs, run) {
  const originals = stubs.map(([model, method]) => [model, method, model[method]]);
  for (const [model, method, implementation] of stubs) model[method] = implementation;
  try {
    return await run();
  } finally {
    for (const [model, method, original] of originals) model[method] = original;
  }
}

const ownerId = '507f1f77bcf86cd799439012';
const eventId = '507f191e810c19729de860ea';
const invitationId = '507f1f77bcf86cd799439011';

test('updateProfile trims the name and 404s for a missing account', async () => {
  let receivedUpdate;
  await withStubs([
    [User, 'findOneAndUpdate', (filter, update) => {
      receivedUpdate = update;
      return query({ toSafeObject: () => ({ id: ownerId, displayName: 'Ahmed' }) });
    }],
  ], async () => {
    const user = await authService.updateProfile(ownerId, { displayName: '  Ahmed  ' });
    assert.equal(user.displayName, 'Ahmed');
    assert.deepEqual(receivedUpdate, { $set: { displayName: 'Ahmed' } });
  });

  await withStubs([
    [User, 'findOneAndUpdate', () => query(null)],
  ], async () => {
    await assert.rejects(
      authService.updateProfile(ownerId, { displayName: 'Ahmed' }),
      (error) => error.statusCode === 404,
    );
  });
});

test('deleteAccount rejects a wrong password without deleting anything', async () => {
  let deletions = 0;
  const countDeletion = () => { deletions += 1; return query({ deletedCount: 0 }); };
  await withStubs([
    [User, 'findById', () => query({
      _id: ownerId,
      isActive: true,
      comparePassword: async () => false,
    })],
    [Rsvp, 'deleteMany', countDeletion],
    [Media, 'deleteMany', countDeletion],
    [Invitation, 'deleteMany', countDeletion],
    [Event, 'deleteMany', countDeletion],
    [User, 'findOneAndDelete', countDeletion],
  ], async () => {
    await assert.rejects(
      authService.deleteAccount(ownerId, { password: 'wrong-password' }),
      (error) => error.statusCode === 401,
    );
    assert.equal(deletions, 0);
  });
});

test('deleteAccount cascades RSVPs, media, invitations, events, then the user', async () => {
  const order = [];
  const record = (label, deletedCount) => (filter) => {
    order.push([label, filter]);
    return query({ deletedCount });
  };
  await withStubs([
    [User, 'findById', () => query({
      _id: ownerId,
      isActive: true,
      comparePassword: async (candidate) => candidate === 'secret123',
    })],
    [Event, 'find', () => query([{ coverImagePublicId: 'cover-1' }, { coverImagePublicId: null }])],
    [Media, 'find', () => query([{ cloudinaryPublicId: 'media-1', mediaType: 'video' }])],
    [Rsvp, 'deleteMany', record('rsvps', 3)],
    [Media, 'deleteMany', record('media', 1)],
    [Invitation, 'deleteMany', record('invitations', 1)],
    [Event, 'deleteMany', record('events', 2)],
    [User, 'findOneAndDelete', (filter) => { order.push(['user', filter]); return query({}); }],
  ], async () => {
    const result = await authService.deleteAccount(ownerId, { password: 'secret123' });
    assert.deepEqual(order.map(([label]) => label), ['rsvps', 'media', 'invitations', 'events', 'user']);
    assert.ok(order.slice(0, 4).every(([, filter]) => filter.ownerId === ownerId));
    assert.deepEqual(order[4][1], { _id: ownerId });
    assert.equal(result.deleted, true);
    assert.equal(result.deletedEvents, 2);
    assert.equal(result.deletedInvitations, 1);
    assert.equal(result.deletedMedia, 1);
    assert.equal(result.deletedRsvps, 3);
    // Cloudinary is not configured in tests: cleanup is skipped, not fatal.
    assert.deepEqual(result.cloudinary, { attempted: 0, failed: 0 });
  });
});

test('createPublicRsvp stores a guest reply without exposing the owner', async () => {
  let created;
  await withStubs([
    [Invitation, 'findOne', (filter) => {
      assert.deepEqual(filter, { publicSlug: 'a1b2c3d4e5f6', isPublished: true });
      return query({ _id: invitationId, eventId, ownerId });
    }],
    [Event, 'findById', () => query({ _id: eventId })],
    [Rsvp, 'create', async ([data]) => { created = data; return [new Rsvp(data)]; }],
  ], async () => {
    const rsvp = await invitationsService.createPublicRsvp('a1b2c3d4e5f6', {
      guestName: '  Ahmed  ',
      status: 'declined',
      guestsCount: 4,
      phone: '',
      message: '  Sorry!  ',
    });
    assert.equal(created.guestName, 'Ahmed');
    assert.equal(created.guestsCount, 1);
    assert.equal(created.phone, null);
    assert.equal(created.message, 'Sorry!');
    assert.equal(rsvp.status, 'declined');
    assert.equal('ownerId' in rsvp, false);
  });
});

test('createPublicRsvp 404s for an unpublished or unknown slug', async () => {
  await withStubs([
    [Invitation, 'findOne', () => query(null)],
  ], async () => {
    await assert.rejects(
      invitationsService.createPublicRsvp('a1b2c3d4e5f6', {
        guestName: 'Ahmed',
        status: 'attending',
        guestsCount: 1,
      }),
      (error) => error.statusCode === 404,
    );
  });
});

test('listRsvpsForEvent returns owner RSVPs with a summary', async () => {
  const makeRsvp = (status, guestsCount) => new Rsvp({
    invitationId,
    eventId,
    ownerId,
    guestName: 'Guest',
    status,
    guestsCount,
  });
  await withStubs([
    [Event, 'findOne', () => query({ _id: eventId })],
    [Rsvp, 'find', (filter) => {
      assert.deepEqual(filter, { eventId, ownerId });
      return query([
        makeRsvp('attending', 2),
        makeRsvp('attending', 3),
        makeRsvp('maybe', 1),
        makeRsvp('declined', 1),
      ]);
    }],
  ], async () => {
    const result = await invitationsService.listRsvpsForEvent(ownerId, eventId);
    assert.equal(result.rsvps.length, 4);
    assert.deepEqual(result.summary, {
      total: 4,
      attending: 2,
      declined: 1,
      maybe: 1,
      attendingGuests: 5,
    });
  });
});
