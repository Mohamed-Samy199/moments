import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { USER_ROLES } from '../utils/common/index.js';

const userSchema = new mongoose.Schema({
  displayName: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 100,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
    maxlength: 72,
    select: false,
    validate: {
      validator: (value) => Buffer.byteLength(value, 'utf8') <= 72,
      message: 'Password must not exceed 72 bytes.',
    },
  },
  role: {
    type: String,
    enum: USER_ROLES,
    default: 'user',
    index: true,
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true,
  },
  lastLoginAt: { type: Date },
  authVersion: { type: Number, default: 0, min: 0 },
  passwordResetToken: { type: String, select: false, default: undefined },
  passwordResetExpires: { type: Date, select: false, default: undefined },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      const id = result._id.toString();
      result.id = id;
      result.uid = id;
      delete result._id;
      delete result.__v;
      delete result.password;
      delete result.passwordResetToken;
      delete result.passwordResetExpires;
      delete result.authVersion;
      return result;
    },
  },
});

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return this.toJSON();
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
