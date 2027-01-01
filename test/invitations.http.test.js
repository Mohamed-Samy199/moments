import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.bootstrap.js';

let server;
let baseUrl;
const eventId = '507f1f77bcf86cd799439011';
const invitationId = '507f1f77bcf86cd799439011';

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

const protectedRequests = [
  ['get Event invitation', `/api/events/${eventId}/invitation`, 'GET'],
  ['ensure Event invitation', `/api/events/${eventId}/invitation`, 'PUT'],
  ['delete Event invitation', `/api/events/${eventId}/invitation`, 'DELETE'],
  ['publish invitation', `/api/invitations/${invitationId}/publish`, 'PATCH'],
  ['unpublish invitation', `/api/invitations/${invitationId}/unpublish`, 'PATCH'],
  ['list Event RSVPs', `/api/events/${eventId}/rsvps`, 'GET'],
];

for (const [name, path, method] of protectedRequests) {
  test(`${name} requires a Bearer JWT`, async () => {
    const response = await fetch(`${baseUrl}${path}`, { method });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).success, false);
  });
}

test('public invitation lookup validates slug before accessing MongoDB', async () => {
  const response = await fetch(`${baseUrl}/api/public/invitations/bad!slug`);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).success, false);
});

test('public RSVP validates slug and body before accessing MongoDB', async () => {
  const badSlug = await fetch(`${baseUrl}/api/public/invitations/bad!slug/rsvps`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ guestName: 'Ahmed' }),
  });
  assert.equal(badSlug.status, 400);
  assert.equal((await badSlug.json()).success, false);

  const badBody = await fetch(`${baseUrl}/api/public/invitations/a1b2c3d4e5f6/rsvps`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ guestName: '', status: 'coming', guestsCount: 0 }),
  });
  assert.equal(badBody.status, 400);
  assert.equal((await badBody.json()).success, false);
});

test('public RSVP form post is allowed same-origin but not cross-origin', async () => {
  const formBody = new URLSearchParams({ guestName: '', status: 'attending' });
  const sameOrigin = await fetch(`${baseUrl}/api/public/invitations/a1b2c3d4e5f6/rsvps`, {
    method: 'POST',
    headers: { origin: baseUrl },
    body: formBody,
  });
  // Validation runs before any database access: 400, not a CORS 403.
  assert.equal(sameOrigin.status, 400);
  await sameOrigin.json();

  const crossOrigin = await fetch(`${baseUrl}/api/public/invitations/a1b2c3d4e5f6/rsvps`, {
    method: 'POST',
    headers: { origin: 'https://evil.example.com' },
    body: new URLSearchParams({ guestName: 'Ahmed', status: 'attending' }),
  });
  assert.equal(crossOrigin.status, 403);
  await crossOrigin.json();
});
