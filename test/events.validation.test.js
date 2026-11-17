import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEventSchema,
  eventIdParamsSchema,
  listEventsQuerySchema,
  updateEventSchema,
} from '../src/modules/events/events.validation.js';

test('create event accepts Flutter fields and supplies safe defaults', () => {
  const { error, value } = createEventSchema.validate({
    title: '  Wedding celebration  ',
    eventType: 'wedding',
    eventDate: '2026-12-15',
  });

  assert.equal(error, undefined);
  assert.equal(value.title, 'Wedding celebration');
  assert.equal(value.eventTime, null);
  assert.equal(value.templateId, 'elegant_romantic');
  assert.equal(value.status, 'draft');
});

test('client-supplied ownerId is stripped from event creation data', () => {
  const { error, value } = createEventSchema.validate({
    title: 'Wedding',
    eventDate: '2026-12-15',
    ownerId: '507f1f77bcf86cd799439011',
  }, { stripUnknown: true });

  assert.equal(error, undefined);
  assert.equal('ownerId' in value, false);
});

test('create event rejects impossible dates and unsupported event types', () => {
  assert.ok(createEventSchema.validate({
    title: 'Wedding',
    eventType: 'wedding',
    eventDate: '2026-02-30',
  }).error);
  assert.ok(createEventSchema.validate({
    title: 'Wedding',
    eventType: 'corporate_party',
    eventDate: '2026-12-15',
  }).error);
  assert.ok(createEventSchema.validate({
    title: 'Wedding',
    eventDate: '1949-12-31',
  }).error);
  assert.ok(createEventSchema.validate({
    title: 'Wedding',
    eventDate: '2101-01-01',
  }).error);
});

test('custom event type requires a name', () => {
  assert.ok(createEventSchema.validate({
    title: 'Custom event',
    eventType: 'custom',
    eventDate: '2026-12-15',
  }).error);
  assert.equal(createEventSchema.validate({
    title: 'Custom event',
    eventType: 'custom',
    customEventType: 'Company dinner',
    eventDate: '2026-12-15',
  }).error, undefined);
});

test('event time and URLs are validated', () => {
  const valid = createEventSchema.validate({
    title: 'Wedding',
    eventType: 'wedding',
    eventDate: '2026-12-15',
    eventTime: '19:30',
    mapsUrl: 'https://maps.google.com/example',
  });
  assert.equal(valid.error, undefined);

  assert.ok(createEventSchema.validate({
    title: 'Wedding',
    eventDate: '2026-12-15',
    eventTime: '7:30 PM',
  }).error);
  assert.ok(createEventSchema.validate({
    title: 'Wedding',
    eventDate: '2026-12-15',
    mapsUrl: 'javascript:alert(1)',
  }).error);
});

test('update event requires at least one valid field', () => {
  assert.ok(updateEventSchema.validate({}).error);
  assert.ok(updateEventSchema.validate({ eventType: 'custom' }).error);
  assert.equal(updateEventSchema.validate({ title: 'Updated title' }).error, undefined);
});

test('list query normalizes pagination and rejects reversed date range', () => {
  const { error, value } = listEventsQuerySchema.validate({
    eventType: 'birthday',
    period: 'upcoming',
    page: '2',
    limit: '10',
  });
  assert.equal(error, undefined);
  assert.equal(value.page, 2);
  assert.equal(value.limit, 10);
  assert.equal(value.search, '');
  assert.equal(value.timezoneOffsetMinutes, 0);

  const defaults = listEventsQuerySchema.validate({});
  assert.equal(defaults.error, undefined);
  assert.equal(defaults.value.limit, 100);
  assert.equal(defaults.value.timezoneOffsetMinutes, 0);
  assert.equal(listEventsQuerySchema.validate({ search: 'عيد ميلاد'.repeat(30) }).error, undefined);

  assert.ok(listEventsQuerySchema.validate({
    fromDate: '2026-12-20',
    toDate: '2026-12-01',
  }).error);
});

test('event route parameter must be a MongoDB ObjectId', () => {
  assert.equal(eventIdParamsSchema.validate({ eventId: '507f1f77bcf86cd799439011' }).error, undefined);
  assert.ok(eventIdParamsSchema.validate({ eventId: 'not-an-id' }).error);
});
