import { Router } from 'express';
import * as authController from './auth.controller.js';
import { protect } from '../../middlewares/auth.middleware.js';
import { isAdmin } from '../../middlewares/role.middleware.js';
import validate from '../../middlewares/validate.middleware.js';
import { authLimiter, forgotPasswordLimiter } from '../../middlewares/rateLimit.middleware.js';
import {
  changePasswordSchema,
  changeRoleSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordParamsSchema,
  resetPasswordSchema,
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
