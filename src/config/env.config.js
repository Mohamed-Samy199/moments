import 'dotenv/config';
import Joi from 'joi';

const schema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().integer().min(1).max(65535).default(4000),
  MONGODB_URI: Joi.string().min(1).default('mongodb://127.0.0.1:27017/moments_dev'),
  JWT_SECRET: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string()
      .min(32)
      .invalid('change-this-development-secret-to-a-random-string-before-deploy')
      .required(),
    otherwise: Joi.string().min(12).default('development-only-secret-change-before-deploy'),
  }),
  JWT_EXPIRES_IN: Joi.string().min(1).default('1d'),
  CLIENT_URL: Joi.string().allow('').default('http://localhost:3000'),
  PASSWORD_RESET_URL: Joi.string().uri({ allowRelative: false }).allow('').default(''),
  CLOUDINARY_CLOUD_NAME: Joi.string().allow('').default(''),
  CLOUDINARY_API_KEY: Joi.string().allow('').default(''),
  CLOUDINARY_API_SECRET: Joi.string().allow('').default(''),
  SMTP_HOST: Joi.string().allow('').default(''),
  SMTP_PORT: Joi.number().integer().min(1).max(65535).default(587),
  SMTP_SECURE: Joi.boolean().default(false),
  SMTP_USER: Joi.string().allow('').default(''),
  SMTP_PASSWORD: Joi.string().allow('').default(''),
  MAIL_FROM: Joi.string().allow('').default(''),
  RATE_LIMIT_WINDOW_MS: Joi.number().integer().min(1000).default(900000),
  RATE_LIMIT_MAX: Joi.number().integer().min(1).default(200),
  MAX_IMAGE_SIZE_MB: Joi.number().integer().min(1).default(10),
  MAX_MEDIA_SIZE_MB: Joi.number().integer().min(1).default(10),
}).unknown(true);

const { error, value } = schema.validate(process.env, {
  abortEarly: false,
  convert: true,
});

if (error) {
  const details = error.details.map(({ message }) => message).join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

const cloudinaryValues = [
  value.CLOUDINARY_CLOUD_NAME,
  value.CLOUDINARY_API_KEY,
  value.CLOUDINARY_API_SECRET,
];
const hasAnyCloudinaryValue = cloudinaryValues.some(Boolean);
const hasAllCloudinaryValues = cloudinaryValues.every(Boolean);
if (hasAnyCloudinaryValue && !hasAllCloudinaryValues) {
  throw new Error('Set all three Cloudinary variables, or leave all three empty.');
}

const smtpValues = [value.SMTP_HOST, value.SMTP_USER, value.SMTP_PASSWORD];
const hasAnySmtpValue = smtpValues.some(Boolean);
const hasAllSmtpValues = smtpValues.every(Boolean);
if (hasAnySmtpValue && !hasAllSmtpValues) {
  throw new Error('Set SMTP_HOST, SMTP_USER and SMTP_PASSWORD together, or leave them empty.');
}

export const env = Object.freeze({
  NODE_ENV: value.NODE_ENV,
  PORT: value.PORT,
  MONGODB_URI: value.MONGODB_URI,
  JWT_SECRET: value.JWT_SECRET,
  JWT_EXPIRES_IN: value.JWT_EXPIRES_IN,
  CLIENT_URLS: value.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean),
  PASSWORD_RESET_URL: value.PASSWORD_RESET_URL,
  CLOUDINARY_CLOUD_NAME: value.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: value.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: value.CLOUDINARY_API_SECRET,
  CLOUDINARY_CONFIGURED: hasAllCloudinaryValues,
  SMTP_HOST: value.SMTP_HOST,
  SMTP_PORT: value.SMTP_PORT,
  SMTP_SECURE: value.SMTP_SECURE,
  SMTP_USER: value.SMTP_USER,
  SMTP_PASSWORD: value.SMTP_PASSWORD,
  MAIL_FROM: value.MAIL_FROM || value.SMTP_USER,
  EMAIL_CONFIGURED: hasAllSmtpValues,
  RATE_LIMIT_WINDOW_MS: value.RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX: value.RATE_LIMIT_MAX,
  MAX_IMAGE_SIZE_MB: value.MAX_IMAGE_SIZE_MB,
  MAX_MEDIA_SIZE_MB: value.MAX_MEDIA_SIZE_MB,
});
