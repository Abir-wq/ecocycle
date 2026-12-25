import mongoose from 'mongoose';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    message = Object.values(details)[0];
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err?.code === 11000) {
    status = 409;
    message = `Duplicate value for ${Object.keys(err.keyValue || {}).join(', ') || 'field'}`;
  } else if (typeof err?.type === 'string' && err.type.startsWith('Stripe')) {
    // Never leak gateway internals; card errors are safe to show
    status = err.type === 'StripeCardError' ? 402 : 502;
    message = err.type === 'StripeCardError' ? err.message : 'Payment gateway error. Please try again later.';
    console.error('Stripe error:', err.type, err.message);
  } else if (err?.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = 'Image must be 2 MB or smaller';
  }

  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status >= 500 && env.nodeEnv === 'production' ? 'Internal server error' : message,
    ...(details ? { errors: details } : {}),
  });
}
