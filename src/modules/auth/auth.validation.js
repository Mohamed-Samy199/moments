import Joi from 'joi';
import { USER_ROLES } from '../../utils/common/index.js';

const passwordSchema = Joi.string()
  .min(6)
  .max(72)
  .custom((value, helpers) => {
    if (Buffer.byteLength(value, 'utf8') > 72) return helpers.error('string.max');
    return value;
  })
  .messages({
    'string.min': 'Password must be at least 6 characters long.',
    'string.max': 'Password is too long.',
    'string.empty': 'Password is required.',
    'any.required': 'Password is required.',
  });

const emailSchema = Joi.string()
  .trim()
  .lowercase()
  .email({ minDomainSegments: 2, tlds: { allow: false } })
  .max(254)
  .messages({
    'string.email': 'Enter a valid email address.',
    'string.empty': 'Email is required.',
    'any.required': 'Email is required.',
  });

const displayNameSchema = Joi.string().trim().min(1).max(100).required().messages({
  'string.empty': 'Display name is required.',
  'any.required': 'Display name is required.',
  'string.max': 'Display name is too long.',
});

export const registerSchema = Joi.object({
  displayName: displayNameSchema,
  email: emailSchema.required(),
  password: passwordSchema.required(),
});

// Profile editing currently covers the display name only; the email address
// is the sign-in identifier and is not changeable through this endpoint.
export const updateProfileSchema = Joi.object({
  displayName: displayNameSchema,
});

export const deleteAccountSchema = Joi.object({
  password: passwordSchema.required(),
});

export const loginSchema = Joi.object({
  email: emailSchema.required(),
  password: passwordSchema.required(),
});

export const forgotPasswordSchema = Joi.object({
  email: emailSchema.required(),
});

export const changePasswordSchema = Joi.object({
  currentPassword: passwordSchema.required(),
  newPassword: passwordSchema
    .invalid(Joi.ref('currentPassword'))
    .required()
    .messages({
      'any.invalid': 'The new password must be different from the current password.',
    }),
  newPasswordConfirm: Joi.string()
    .valid(Joi.ref('newPassword'))
    .required()
    .messages({
      'any.only': 'New password confirmation does not match.',
      'any.required': 'New password confirmation is required.',
    }),
});

export const resetPasswordSchema = Joi.object({
  password: passwordSchema.required(),
  confirmPassword: Joi.string()
    .valid(Joi.ref('password'))
    .required()
    .messages({
      'any.only': 'Password confirmation does not match.',
      'any.required': 'Password confirmation is required.',
    }),
});

export const resetPasswordParamsSchema = Joi.object({
  token: Joi.string().hex().length(64).required().messages({
    'string.hex': 'The password reset token is invalid.',
    'string.length': 'The password reset token is invalid.',
    'any.required': 'The password reset token is required.',
  }),
});

export const changeRoleSchema = Joi.object({
  role: Joi.string().valid(...USER_ROLES).required().messages({
    'any.only': 'Role must be user or admin.',
    'any.required': 'Role is required.',
  }),
});

export const userIdParamsSchema = Joi.object({
  userId: Joi.string().hex().length(24).required().messages({
    'string.hex': 'User ID must be a valid MongoDB ObjectId.',
    'string.length': 'User ID must be a valid MongoDB ObjectId.',
    'any.required': 'User ID is required.',
  }),
});
