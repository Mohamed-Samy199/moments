import test from 'node:test';
import assert from 'node:assert/strict';
import {
  changePasswordSchema,
  changeRoleSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordParamsSchema,
  resetPasswordSchema,
  updateProfileSchema,
  userIdParamsSchema,
} from '../src/modules/auth/auth.validation.js';

test('register accepts the Flutter minimum password length and normalizes email', () => {
  const { error, value } = registerSchema.validate({
    displayName: '  A  ',
    email: '  Test@Example.com  ',
    password: '123456',
  });

  assert.equal(error, undefined);
  assert.equal(value.displayName, 'A');
  assert.equal(value.email, 'test@example.com');
});

test('register rejects malformed email, empty name, and short password', () => {
  const { error } = registerSchema.validate({
    displayName: ' ',
    email: 'not-an-email',
    password: '12345',
  });

  assert.ok(error);
});

test('login requires a valid email and password', () => {
  assert.equal(loginSchema.validate({ email: 'user@example.com', password: 'abcdef' }).error, undefined);
  assert.ok(loginSchema.validate({ email: 'invalid', password: 'abcdef' }).error);
});

test('forgot-password validates and normalizes the email field', () => {
  const { error, value } = forgotPasswordSchema.validate({ email: 'USER@EXAMPLE.COM' });
  assert.equal(error, undefined);
  assert.equal(value.email, 'user@example.com');
});

test('change-password requires a matching confirmation and a different password', () => {
  assert.ok(changePasswordSchema.validate({
    currentPassword: 'secret123',
    newPassword: 'secret123',
    newPasswordConfirm: 'secret123',
  }).error);
  assert.ok(changePasswordSchema.validate({
    currentPassword: 'secret123',
    newPassword: 'other456',
    newPasswordConfirm: 'other789',
  }).error);
  assert.equal(changePasswordSchema.validate({
    currentPassword: 'secret123',
    newPassword: 'other456',
    newPasswordConfirm: 'other456',
  }).error, undefined);
});

test('reset-password requires a matching password confirmation', () => {
  assert.equal(resetPasswordSchema.validate({
    password: 'newpass123',
    confirmPassword: 'newpass123',
  }).error, undefined);
  assert.ok(resetPasswordSchema.validate({
    password: 'newpass123',
    confirmPassword: 'different123',
  }).error);
});

test('reset-password requires a 64-character hexadecimal token', () => {
  assert.equal(resetPasswordParamsSchema.validate({ token: 'a'.repeat(64) }).error, undefined);
  assert.ok(resetPasswordParamsSchema.validate({ token: 'not-a-token' }).error);
});

test('admin role and 24-character MongoDB user ID are validated', () => {
  assert.equal(changeRoleSchema.validate({ role: 'admin' }).error, undefined);
  assert.equal(changeRoleSchema.validate({ role: 'user' }).error, undefined);
  assert.ok(changeRoleSchema.validate({ role: 'doctor' }).error);
  assert.equal(userIdParamsSchema.validate({ userId: '507f1f77bcf86cd799439011' }).error, undefined);
  assert.ok(userIdParamsSchema.validate({ userId: 'invalid-id' }).error);
});

test('passwords exceeding bcrypt byte limit are rejected', () => {
  const { error } = loginSchema.validate({
    email: 'user@example.com',
    password: '😀'.repeat(19),
  });
  assert.ok(error);
});

test('update-profile requires a non-empty display name and trims it', () => {
  const { error, value } = updateProfileSchema.validate({ displayName: '  Ahmed  ' });
  assert.equal(error, undefined);
  assert.equal(value.displayName, 'Ahmed');
  assert.ok(updateProfileSchema.validate({}).error);
  assert.ok(updateProfileSchema.validate({ displayName: ' ' }).error);
  assert.ok(updateProfileSchema.validate({ displayName: 'x'.repeat(101) }).error);
});

test('delete-account requires the current password', () => {
  assert.equal(deleteAccountSchema.validate({ password: 'secret123' }).error, undefined);
  assert.ok(deleteAccountSchema.validate({}).error);
  assert.ok(deleteAccountSchema.validate({ password: '' }).error);
});
