'use client';
import { createAuthClient } from 'better-auth/react';
import { jwtClient, inferAdditionalFields } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  plugins: [
    jwtClient(),
    inferAdditionalFields({
      user: { role: { type: 'string', input: false }, phone: { type: 'string', required: false }, isActive: { type: 'boolean', input: false } },
    }),
  ],
});

export const { useSession, signIn, signUp, signOut } = authClient;
export const ROLE_HOME = { customer: '/dashboard', operator: '/operator/dashboard', admin: '/admin/dashboard' };
