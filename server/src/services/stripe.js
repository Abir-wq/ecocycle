import Stripe from 'stripe';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

let client = null;
export function stripe() {
  if (!env.stripeSecret) throw new AppError(503, 'Payment gateway is not configured');
  if (!client) client = new Stripe(env.stripeSecret);
  return client;
}

// Zero-decimal currencies per Stripe docs; BDT/USD use 2 decimals.
const ZERO_DECIMAL = ['bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf'];
export const toMinor = (amount, currency = env.currency) =>
  ZERO_DECIMAL.includes(currency) ? Math.round(amount) : Math.round(amount * 100);
