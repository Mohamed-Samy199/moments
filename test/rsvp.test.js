import test from 'node:test';
import assert from 'node:assert/strict';
import { Rsvp } from '../src/models/Rsvp.model.js';
import { createRsvpSchema } from '../src/modules/invitations/invitations.validation.js';

test('RSVP JSON exposes string IDs and the guest fields', () => {
  const rsvp = new Rsvp({
    invitationId: '507f1f77bcf86cd799439011',
    eventId: '507f191e810c19729de860ea',
    ownerId: '507f1f77bcf86cd799439012',
    guestName: 'Ahmed',
    status: 'attending',
    guestsCount: 2,
    phone: '+201012345678',
    message: 'Mabrook!',
  });

  const value = rsvp.toJSON();
  assert.equal(value.id, rsvp._id.toString());
  assert.equal(value.invitationId, '507f1f77bcf86cd799439011');
  assert.equal(value.eventId, '507f191e810c19729de860ea');
  assert.equal(value.ownerId, '507f1f77bcf86cd799439012');
  assert.equal(value.guestName, 'Ahmed');
  assert.equal(value.status, 'attending');
  assert.equal(value.guestsCount, 2);
  assert.equal('_id' in value, false);
  assert.equal('__v' in value, false);
});

test('RSVP model defaults and rejects unknown statuses and bad counts', () => {
  const rsvp = new Rsvp({
    invitationId: '507f1f77bcf86cd799439011',
    eventId: '507f191e810c19729de860ea',
    ownerId: '507f1f77bcf86cd799439012',
    guestName: 'Ahmed',
  });
  assert.equal(rsvp.status, 'attending');
  assert.equal(rsvp.guestsCount, 1);
  assert.equal(rsvp.phone, null);
  assert.equal(rsvp.message, null);
  assert.equal(rsvp.validateSync(), undefined);

  rsvp.status = 'coming';
  rsvp.guestsCount = 0;
  const errors = rsvp.validateSync().errors;
  assert.ok(errors.status);
  assert.ok(errors.guestsCount);
});

test('RSVP indexes support invitation and owner-event lookups', () => {
  const indexes = Rsvp.schema.indexes();
  assert.ok(indexes.some(([fields]) => fields.invitationId === 1 && fields.createdAt === -1));
  assert.ok(indexes.some(([fields]) => (
    fields.ownerId === 1 && fields.eventId === 1 && fields.createdAt === -1
  )));
});

test('create RSVP validation applies defaults and trims the guest name', () => {
  const { error, value } = createRsvpSchema.validate({ guestName: '  Ahmed  ' });
  assert.equal(error, undefined);
  assert.equal(value.guestName, 'Ahmed');
  assert.equal(value.status, 'attending');
  assert.equal(value.guestsCount, 1);
});

test('create RSVP validation accepts the public form payload', () => {
  const { error, value } = createRsvpSchema.validate({
    guestName: 'Ahmed',
    status: 'maybe',
    guestsCount: '3',
    phone: '',
    message: '',
  });
  assert.equal(error, undefined);
  assert.equal(value.guestsCount, 3);
});

test('create RSVP validation rejects bad status, counts, phone, and long text', () => {
  assert.ok(createRsvpSchema.validate({}).error);
  assert.ok(createRsvpSchema.validate({ guestName: ' ' }).error);
  assert.ok(createRsvpSchema.validate({ guestName: 'A', status: 'coming' }).error);
  assert.ok(createRsvpSchema.validate({ guestName: 'A', guestsCount: 0 }).error);
  assert.ok(createRsvpSchema.validate({ guestName: 'A', guestsCount: 21 }).error);
  assert.ok(createRsvpSchema.validate({ guestName: 'A', guestsCount: 1.5 }).error);
  assert.ok(createRsvpSchema.validate({ guestName: 'A', phone: 'call me!' }).error);
  assert.ok(createRsvpSchema.validate({ guestName: 'A', message: 'x'.repeat(501) }).error);
  assert.ok(createRsvpSchema.validate({ guestName: 'x'.repeat(101) }).error);
});
