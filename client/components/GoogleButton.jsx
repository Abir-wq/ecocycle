'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { FcGoogle } from 'react-icons/fc';
import { signIn } from '@/lib/auth-client';

export default function GoogleButton({ label = 'Continue with Google' }) {
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const { error } = await signIn.social({ provider: 'google', callbackURL: '/auth/redirect', errorCallbackURL: '/login?error=google' });
    if (error) {
      toast.error(error.message || 'Google sign-in is not available');
      setBusy(false);
    }
  }
  return (
    <button type="button" onClick={go} disabled={busy} className="btn btn-outline w-full gap-3">
      {busy ? <span className="loading loading-spinner loading-sm" /> : <FcGoogle className="text-xl" />} {label}
    </button>
  );
}
