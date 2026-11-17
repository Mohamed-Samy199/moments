import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.bootstrap.js';

let server;
let baseUrl;
const eventId = '507f1f77bcf86cd799439011';

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

const protectedRequests = [
  ['list events', '/api/events', 'GET'],
  ['create event', '/api/events', 'POST', { title: 'Test Event', eventDate: '2026-12-15' }],
  ['get one event', `/api/events/${eventId}`, 'GET'],
  ['update event', `/api/events/${eventId}`, 'PATCH', { title: 'Updated event' }],
  ['upload event cover', `/api/events/${eventId}/cover`, 'POST'],
  ['delete event', `/api/events/${eventId}`, 'DELETE'],
];

for (const [name, path, method, body] of protectedRequests) {
  test(`${name} requires authentication`, async () => {
    const options = { method };
    if (body) {
      options.headers = { 'content-type': 'application/json' };
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${baseUrl}${path}`, options);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).success, false);
  });
}
