import { ApiError } from '../utils/ApiError.js';

export const requireRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.auth?.userId) {
    return next(ApiError.unauthorized('Authentication is required to access this resource.'));
  }
  if (!allowedRoles.includes(req.auth.role)) {
    return next(ApiError.forbidden('You are not allowed to perform this action.'));
  }
  return next();
};

export const isAdmin = requireRoles('admin');
export const requireAdmin = isAdmin;
