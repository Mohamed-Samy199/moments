import compression from 'compression';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.config.js';
import { errorHandler, notFound } from './middlewares/error.middleware.js';
import { ApiError } from './utils/ApiError.js';
import authRouter from './modules/auth/auth.routes.js';
import eventsRouter from './modules/events/events.routes.js';
import invitationsRouter from './modules/invitations/invitations.routes.js';
import mediaRouter from './modules/media/media.routes.js';
import publicInvitationRouter from './modules/public/public-invitation.page.js';

const app = express();
const allowedOrigins = new Set(env.CLIENT_URLS);

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new ApiError(403, 'Request origin is not allowed.'));
  },
}));
app.use(compression());
app.use(rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
app.use('/api/auth', authRouter);
app.use('/api', invitationsRouter);
app.use('/api', mediaRouter);
app.use('/api/events', eventsRouter);

app.use(publicInvitationRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
