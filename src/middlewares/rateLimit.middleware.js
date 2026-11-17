import rateLimit from 'express-rate-limit';

const standardOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  handler(req, res) {
    return res.status(429).json({
      success: false,
      statusCode: 429,
      message: 'Too many requests. Please try again later.',
    });
  },
};

export const authLimiter = rateLimit({
  ...standardOptions,
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

export const forgotPasswordLimiter = rateLimit({
  ...standardOptions,
  windowMs: 60 * 60 * 1000,
  limit: 5,
});
