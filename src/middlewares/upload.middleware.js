import multer from 'multer';
import { env } from '../config/env.config.js';
import { ApiError } from '../utils/ApiError.js';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const GALLERY_MIME_TYPES = new Set([
  ...IMAGE_MIME_TYPES,
  'image/gif',
  'image/heic',
  'image/heif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

const imageUploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_IMAGE_SIZE_MB * 1024 * 1024,
    files: 1,
    fields: 20,
  },
  fileFilter(_req, file, callback) {
    if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
      return callback(new ApiError(415, 'This file type is not supported.'));
    }
    return callback(null, true);
  },
});

export const uploadEventCover = imageUploader.single('coverImage');

const galleryUploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_MEDIA_SIZE_MB * 1024 * 1024,
    files: 1,
    fields: 2,
  },
  fileFilter(_req, file, callback) {
    if (!GALLERY_MIME_TYPES.has(file.mimetype)) {
      return callback(new ApiError(415, 'This media file type is not supported.'));
    }
    return callback(null, true);
  },
});

export const uploadGalleryFile = galleryUploader.single('file');
