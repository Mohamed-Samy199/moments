import * as authService from './auth.service.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  return ApiResponse.created(res, 'Account created successfully.', result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return ApiResponse.ok(res, 'Signed in successfully.', result);
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.auth.userId);
  return ApiResponse.ok(res, 'Profile fetched successfully.', { user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.auth.userId, req.body);
  return ApiResponse.ok(res, 'Profile updated successfully.', { user });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const result = await authService.deleteAccount(req.auth.userId, req.body);
  return ApiResponse.ok(res, 'Account deleted successfully.', result);
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.auth.userId, req.body);
  return ApiResponse.ok(res, 'Password changed successfully.', result);
});

export const logout = asyncHandler(async (req, res) => ApiResponse.ok(res, 'Signed out successfully.'));

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  return ApiResponse.ok(res, result.message);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.params.token, req.body.password);
  return ApiResponse.ok(res, result.message);
});

export const changeUserRole = asyncHandler(async (req, res) => {
  const result = await authService.changeUserRole(
    req.params.userId,
    req.body.role,
    req.auth.userId,
  );
  return ApiResponse.ok(
    res,
    `Role changed from ${result.oldRole} to ${result.newRole}.`,
    { user: result.user },
  );
});
