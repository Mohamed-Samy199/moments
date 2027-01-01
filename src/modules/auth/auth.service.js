import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.config.js';
import { isCloudinaryConfigured } from '../../config/cloudinary.js';
import { DatabaseRepository } from '../../db/database.repository.js';
import { Event } from '../../models/Event.model.js';
import { Invitation } from '../../models/Invitation.model.js';
import { Media } from '../../models/Media.model.js';
import { Rsvp } from '../../models/Rsvp.model.js';
import { User } from '../../models/User.model.js';
import { USER_ROLES } from '../../utils/common/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { deleteCloudinaryAsset } from '../../utils/cloudinary.js';
import { createAccessToken } from '../../utils/jwt.js';
import { sendEmail } from '../../utils/mailer.js';

const userRepository = new DatabaseRepository(User);
const eventRepository = new DatabaseRepository(Event);
const invitationRepository = new DatabaseRepository(Invitation);
const mediaRepository = new DatabaseRepository(Media);
const rsvpRepository = new DatabaseRepository(Rsvp);
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const GENERIC_RESET_MESSAGE = 'If an account with that email exists, a password reset link will be sent.';

function createSession(user) {
  return {
    user: user.toSafeObject(),
    accessToken: createAccessToken(user),
    tokenType: 'Bearer',
    expiresIn: env.JWT_EXPIRES_IN,
  };
}

function hashResetToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function buildResetUrl(token) {
  const resetUrl = env.PASSWORD_RESET_URL
    ? new URL(env.PASSWORD_RESET_URL)
    : new URL('/reset-password', env.CLIENT_URLS[0] ?? 'http://localhost:3000');
  resetUrl.searchParams.set('token', token);
  return resetUrl.toString();
}

export const register = async ({ displayName, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await userRepository.findOne({ email: normalizedEmail }, { select: '_id' });
  if (existingUser) throw ApiError.conflict('An account with this email already exists.');

  const user = await userRepository.create({
    displayName: displayName.trim(),
    email: normalizedEmail,
    password,
  });
  return createSession(user);
};

export const login = async ({ email, password }) => {
  const user = await userRepository.findOne(
    { email: email.trim().toLowerCase() },
    { select: '+password' },
  );
  const passwordMatches = user ? await user.comparePassword(password) : false;
  if (!user || !user.isActive || !passwordMatches) {
    throw ApiError.unauthorized('Email or password is incorrect.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  return createSession(user);
};

export const getMe = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user || !user.isActive) throw ApiError.notFound('Account not found.');
  return user.toSafeObject();
};

export const updateProfile = async (userId, { displayName }) => {
  const user = await userRepository.findOneAndUpdate(
    { _id: userId, isActive: true },
    { $set: { displayName: displayName.trim() } },
  );
  if (!user) throw ApiError.notFound('Account not found.');
  return user.toSafeObject();
};

// Account deletion must not be blocked by a storage outage, so Cloudinary
// cleanup is best-effort: failures are logged and counted, never thrown.
async function deleteCloudinaryAssetsBestEffort(assets) {
  if (assets.length === 0 || !isCloudinaryConfigured) {
    return { attempted: 0, failed: 0 };
  }
  const results = await Promise.allSettled(assets.map(async ({ publicId, resourceType }) => {
    const result = await deleteCloudinaryAsset(publicId, resourceType);
    if (!['ok', 'not found'].includes(result?.result)) {
      throw new Error('Cloudinary asset deletion was not confirmed.');
    }
  }));
  const failed = results.filter((result) => result.status === 'rejected').length;
  if (failed > 0) {
    console.error(`[auth] ${failed} Cloudinary asset(s) could not be removed during account deletion.`);
  }
  return { attempted: assets.length, failed };
}

export const deleteAccount = async (userId, { password }) => {
  const user = await userRepository.findById(userId, { select: '+password' });
  if (!user || !user.isActive) throw ApiError.notFound('Account not found.');
  if (!(await user.comparePassword(password))) {
    throw ApiError.unauthorized('The password is incorrect.');
  }

  const ownerId = user._id;
  const [events, mediaItems] = await Promise.all([
    eventRepository.findMany({ ownerId }),
    mediaRepository.findMany({ ownerId }, { select: '+cloudinaryPublicId' }),
  ]);
  const cloudinaryAssets = [
    ...events
      .filter((event) => event.coverImagePublicId)
      .map((event) => ({ publicId: event.coverImagePublicId, resourceType: 'image' })),
    ...mediaItems.map((item) => ({
      publicId: item.cloudinaryPublicId,
      resourceType: item.mediaType === 'video' ? 'video' : 'image',
    })),
  ].filter((asset, index, assets) => (
    assets.findIndex((other) => (
      other.publicId === asset.publicId && other.resourceType === asset.resourceType
    )) === index
  ));
  const cloudinary = await deleteCloudinaryAssetsBestEffort(cloudinaryAssets);

  // Children first, account last. There is no transaction (the deployment
  // may be a standalone MongoDB), so a failure midway leaves the account in
  // place and the request can simply be retried.
  const deletedRsvps = await rsvpRepository.deleteMany({ ownerId });
  const deletedMedia = await mediaRepository.deleteMany({ ownerId });
  const deletedInvitations = await invitationRepository.deleteMany({ ownerId });
  const deletedEvents = await eventRepository.deleteMany({ ownerId });
  await userRepository.findOneAndDelete({ _id: ownerId });

  return {
    deleted: true,
    deletedEvents: deletedEvents.deletedCount ?? 0,
    deletedInvitations: deletedInvitations.deletedCount ?? 0,
    deletedMedia: deletedMedia.deletedCount ?? 0,
    deletedRsvps: deletedRsvps.deletedCount ?? 0,
    cloudinary,
  };
};

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await userRepository.findById(userId, { select: '+password' });
  if (!user || !user.isActive) throw ApiError.notFound('Account not found.');
  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.unauthorized('The current password is incorrect.');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const updatedUser = await userRepository.findOneAndUpdate(
    { _id: user._id, password: user.password, authVersion: user.authVersion },
    {
      $set: { password: passwordHash },
      $unset: { passwordResetToken: 1, passwordResetExpires: 1 },
      $inc: { authVersion: 1 },
    },
  );
  if (!updatedUser) {
    throw ApiError.conflict('The password changed in another session. Please sign in again.');
  }
  return createSession(updatedUser);
};

export const forgotPassword = async (email) => {
  if (!env.EMAIL_CONFIGURED) {
    throw ApiError.serviceUnavailable('Password recovery is unavailable because email delivery is not configured.');
  }

  const user = await userRepository.findOne({ email: email.trim().toLowerCase() });
  if (!user || !user.isActive) return { message: GENERIC_RESET_MESSAGE };

  const rawToken = randomBytes(32).toString('hex');
  user.passwordResetToken = hashResetToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  const resetUrl = buildResetUrl(rawToken);
  const safeName = escapeHtml(user.displayName);
  try {
    await sendEmail({
      to: user.email,
      subject: 'Reset your Moments password',
      text: `Hello ${user.displayName},\n\nTo reset your password, open the link below within 15 minutes:\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
      html: `<div dir="ltr" lang="en"><p>Hello ${safeName},</p><p>We received a request to reset your Moments password.</p><p><a href="${escapeHtml(resetUrl)}">Reset your password</a></p><p>This link expires in 15 minutes. If you did not request a reset, ignore this email.</p></div>`,
    });
  } catch (error) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save().catch((cleanupError) => {
      console.error('[auth] Failed to clear an unsent password reset token:', cleanupError.message);
    });
    console.error('[auth] Password reset email delivery failed:', error.message);
    if (error instanceof ApiError) throw error;
    throw ApiError.serviceUnavailable('Unable to send a password reset email right now. Please try again later.');
  }

  return { message: GENERIC_RESET_MESSAGE };
};

export const resetPassword = async (rawToken, newPassword) => {
  const passwordHash = await bcrypt.hash(newPassword, 12);
  const user = await userRepository.findOneAndUpdate(
    {
      passwordResetToken: hashResetToken(rawToken),
      passwordResetExpires: { $gt: new Date() },
      isActive: true,
    },
    {
      $set: { password: passwordHash },
      $unset: { passwordResetToken: 1, passwordResetExpires: 1 },
      $inc: { authVersion: 1 },
    },
  );

  if (!user) throw ApiError.badRequest('The password reset link is invalid or expired.');
  return { message: 'Password updated. You can now sign in.' };
};

export const changeUserRole = async (targetUserId, newRole, adminId) => {
  if (!USER_ROLES.includes(newRole)) {
    throw ApiError.badRequest(`Role must be one of: ${USER_ROLES.join(', ')}.`);
  }
  if (targetUserId.toString() === adminId.toString()) {
    throw ApiError.badRequest('You cannot change your own role.');
  }

  const targetUser = await userRepository.findById(targetUserId);
  if (!targetUser) throw ApiError.notFound('User not found.');
  if (targetUser.role === newRole) {
    throw ApiError.badRequest(`User already has role: ${newRole}.`);
  }

  const updatedUser = await userRepository.findOneAndUpdate(
    { _id: targetUserId, role: targetUser.role },
    { $set: { role: newRole } },
  );
  if (!updatedUser) throw ApiError.conflict('The user role changed in another request.');

  return {
    user: updatedUser.toSafeObject(),
    oldRole: targetUser.role,
    newRole,
  };
};
