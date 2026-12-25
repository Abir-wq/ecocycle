import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins';
import { nextCookies } from 'better-auth/next-js';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { ObjectId } from 'mongodb';
import { client, db } from './db';

const baseURL = (process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '');
const PHONE_RX = /^\+?[0-9\s-]{7,20}$/;

export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 64, autoSignIn: true },
  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, prompt: 'select_account' } }
      : {},
  user: {
    additionalFields: {
      // input:false → can never be set or changed by the user through Better Auth endpoints
      role: { type: 'string', defaultValue: 'customer', input: false },
      isActive: { type: 'boolean', defaultValue: true, input: false },
      phone: { type: 'string', required: false },
      address: { type: 'string', required: false, input: false },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  // Brute-force protection, slightly more lenient than the default (3 / 10s) so demo users can switch accounts
  rateLimit: {
    customRules: {
      '/sign-in/email': { window: 60, max: 10 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === '/sign-up/email') {
        const { name, phone } = ctx.body || {};
        if (!name || String(name).trim().length < 2) throw new APIError('BAD_REQUEST', { message: 'Full name is required' });
        if (!phone || !PHONE_RX.test(String(phone))) throw new APIError('BAD_REQUEST', { message: 'A valid phone number is required' });
      }
      if (ctx.path === '/update-user' && ctx.body && ('role' in ctx.body || 'isActive' in ctx.body)) {
        throw new APIError('FORBIDDEN', { message: 'You cannot change your role' });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        // Public sign-up (email or Google) can only ever create Customer accounts.
        before: async (user) => ({ data: { ...user, role: 'customer', isActive: true } }),
      },
    },
    session: {
      create: {
        // Block sign-in for deactivated accounts (e.g. deactivated operators)
        before: async (session) => {
          const u = await db.collection('user').findOne({ _id: new ObjectId(String(session.userId)) }, { projection: { isActive: 1 } });
          if (u && u.isActive === false) throw new APIError('FORBIDDEN', { message: 'Your account has been deactivated. Contact the administrator.' });
          return { data: session };
        },
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        expirationTime: '15m',
        definePayload: ({ user }) => ({ id: user.id, email: user.email, name: user.name, role: user.role }),
      },
    }),
    nextCookies(),
  ],
});

export const ROLE_HOME = { customer: '/dashboard', operator: '/operator/dashboard', admin: '/admin/dashboard' };
