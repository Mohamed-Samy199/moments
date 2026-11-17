import nodemailer from 'nodemailer';
import { env } from '../config/env.config.js';
import { ApiError } from './ApiError.js';

let transporter;

function getTransporter() {
  if (!env.EMAIL_CONFIGURED) {
    throw new ApiError(503, 'Email delivery is not configured for password recovery.');
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  return getTransporter().sendMail({
    from: env.MAIL_FROM,
    to,
    subject,
    text,
    html,
  });
}
