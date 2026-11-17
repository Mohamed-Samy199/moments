import jwt from 'jsonwebtoken';
import { env } from '../config/env.config.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : null;

  if (!token) throw new ApiError(401, 'Authentication is required to access this resource.');

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'The access token is invalid or expired.');
  }

  const userId = payload && typeof payload === 'object' ? payload.sub ?? payload.userId : null;
  if (!userId) throw new ApiError(401, 'The access token is invalid or expired.');

  const user = await User.findById(userId)
    .select('_id displayName email role isActive authVersion createdAt updatedAt');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'The account does not exist or is inactive.');
  }
  if (payload.version !== user.authVersion) {
    throw new ApiError(401, 'The session has expired. Please sign in again.');
  }

  req.user = user;
  req.auth = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
  return next();
});
