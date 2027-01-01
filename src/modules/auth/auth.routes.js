import { Router } from 'express';
import * as authController from './auth.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { isAdmin } from '../../middlewares/role.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import { authLimiter, forgotPasswordLimiter } from '../../middlewares/rateLimit.middleware.js';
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
} from './auth.validation.js';

const router = Router();

// Public
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/password-reset', forgotPasswordLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword,
);
router.post(
  '/reset-password/:token',
  authLimiter,
  validate(resetPasswordParamsSchema, 'params'),
  validate(resetPasswordSchema),
  authController.resetPassword,
);

// Protected
router.get('/me', protect, authController.getMe);
router.patch('/me', protect, validate(updateProfileSchema), authController.updateProfile);
// Password confirmation is rate-limited like the other credential checks.
router.delete(
  '/me',
  protect,
  authLimiter,
  validate(deleteAccountSchema),
  authController.deleteAccount,
);
router.post('/logout', protect, authController.logout);
router.patch(
  '/change-password',
  protect,
  validate(changePasswordSchema),
  authController.changePassword,
);

// Admin only
router.patch(
  '/users/:userId/role',
  protect,
  isAdmin,
  validate(userIdParamsSchema, 'params'),
  validate(changeRoleSchema),
  authController.changeUserRole,
);

export default router;
