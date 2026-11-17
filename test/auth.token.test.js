import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.config.js';
import { User } from '../src/models/User.model.js';
import { createAccessToken } from '../src/utils/jwt.js';

test('access JWT carries user id and auth version while JSON hides credential fields', () => {
  const user = new User({
    _id: '507f1f77bcf86cd799439011',
    displayName: 'Test User',
    email: 'test@example.com',
    password: 'secret123',
    role: 'user',
    authVersion: 4,
    passwordResetToken: 'hashed-reset-token',
    passwordResetExpires: new Date(Date.now() + 60000),
  });

  const token = createAccessToken(user);
  const payload = jwt.verify(token, env.JWT_SECRET);
  const safeUser = user.toJSON();

  assert.equal(payload.sub, user.id);
  assert.equal(payload.version, 4);
  assert.equal(env.JWT_EXPIRES_IN, '1d');
  assert.equal(payload.exp - payload.iat, 24 * 60 * 60);
  assert.equal(safeUser.id, user.id);
  assert.equal(safeUser.uid, user.id);
  assert.equal('password' in safeUser, false);
  assert.equal('passwordResetToken' in safeUser, false);
  assert.equal('passwordResetExpires' in safeUser, false);
  assert.equal('authVersion' in safeUser, false);
});
