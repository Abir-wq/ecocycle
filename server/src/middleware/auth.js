import { createRemoteJWKSet, jwtVerify, errors as joseErrors } from 'jose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { isId } from '../utils/helpers.js';

// Better Auth (jwt plugin) publishes its public keys at /api/auth/jwks on the Next.js app.
const JWKS = createRemoteJWKSet(new URL(`${env.clientUrl}/api/auth/jwks`), {
  cooldownDuration: 30_000,
  cacheMaxAge: 10 * 60_000,
});

/**
 * Verifies `Authorization: Bearer <jwt>`:
 *  1. signature against the Better Auth JWKS (EdDSA)
 *  2. issuer + audience + expiry
 *  3. the subject still exists in MongoDB and is active
 * The role is always read from the database, never trusted from the token alone.
 */
export async function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(new AppError(401, 'Authentication required'));

  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWKS, {
      issuer: env.clientUrl,
      audience: env.clientUrl,
      clockTolerance: 5,
    }));
  } catch (err) {
    const expired = err instanceof joseErrors.JWTExpired;
    return next(new AppError(401, expired ? 'Session token expired' : 'Invalid authentication token'));
  }

  if (!payload.sub || !isId(payload.sub)) return next(new AppError(401, 'Invalid token subject'));
  const user = await User.findById(payload.sub).lean();
  if (!user) return next(new AppError(401, 'Account no longer exists'));
  if (user.isActive === false) return next(new AppError(403, 'Your account has been deactivated'));

  req.user = {
    id: String(user._id),
    _id: user._id,
    role: user.role || 'customer',
    name: user.name,
    email: user.email,
    phone: user.phone,
    image: user.image,
  };
  next();
}

/** Role guard: use after authenticate. */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'You do not have permission for this action'));
    next();
  };
