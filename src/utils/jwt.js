import jwt from 'jsonwebtoken';
import { env } from '../config/env.config.js';

export function createAccessToken(user) {
  const userId = user?._id?.toString?.() ?? user?.id?.toString?.();
  if (!userId) throw new TypeError('A persisted user with an id is required to create a token.');

  return jwt.sign(
    {
      sub: userId,
      email: user.email,
      role: user.role ?? 'user',
      version: user.authVersion ?? 0,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );
}
