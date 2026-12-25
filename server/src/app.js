import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import publicRoutes from './routes/public.js';
import profileRoutes from './routes/profile.js';
import notificationRoutes from './routes/notifications.js';
import customerRoutes from './routes/customer.js';
import operatorRoutes from './routes/operator.js';
import adminRoutes from './routes/admin.js';
import paymentRoutes, { webhookHandler } from './routes/payments.js';
import uploadRoutes from './routes/upload.js';
import aiRoutes from './routes/ai.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.clientUrl.split(','), allowedHeaders: ['Content-Type', 'Authorization'], methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] }));
if (env.nodeEnv !== 'test') app.use(morgan('dev'));

// Ensure DB connection (works for long-running server and serverless)
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/', (_req, res) => res.json({ success: true, name: 'EcoCycle API', status: 'ok' }));
app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));

// Stripe webhook needs the raw body, so it is mounted before the JSON parser
app.post('/api/payments/webhook', ...webhookHandler);

app.use(express.json({ limit: '200kb' }));

app.use('/api', publicRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/operator', operatorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/ai', aiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
