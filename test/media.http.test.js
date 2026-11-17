import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.bootstrap.js';

let server;
let baseUrl;
const eventId = '507f1f77bcf86cd799439011';
const mediaId = '507f1f77bcf86cd799439011';

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

const protectedRequests = [
  ['list Event media', `/api/events/${eventId}/media`, 'GET'],
  ['upload Event media', `/api/events/${eventId}/media`, 'POST'],
  ['delete media', `/api/media/${mediaId}`, 'DELETE'],
];

for (const [name, path, method] of protectedRequests) {
  test(`${name} requires a Bearer JWT`, async () => {
    const response = await fetch(`${baseUrl}${path}`, { method });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).success, false);
  });
}

test('Media router does not intercept unrelated API paths', async () => {
  const response = await fetch(`${baseUrl}/api/not-a-media-route`);
  assert.equal(response.status, 404);
});
