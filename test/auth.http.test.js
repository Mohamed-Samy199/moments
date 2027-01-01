import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.bootstrap.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('register rejects invalid data before accessing the database', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ displayName: '', email: 'not-an-email', password: '123' }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.ok(Array.isArray(body.details));
});

test('me endpoint rejects missing bearer token', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).success, false);
});

test('reset-password rejects a missing confirmation before accessing the database', async () => {
  const response = await fetch(`${baseUrl}/api/auth/reset-password/${'a'.repeat(64)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password: 'newsecret123' }),
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).success, false);
});

test('profile update and account deletion reject a missing bearer token', async () => {
  for (const method of ['PATCH', 'DELETE']) {
    const response = await fetch(`${baseUrl}/api/auth/me`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ displayName: 'Ahmed', password: 'secret123' }),
    });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).success, false);
  }
});
