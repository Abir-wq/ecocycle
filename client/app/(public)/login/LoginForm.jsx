'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { signIn, ROLE_HOME } from '@/lib/auth-client';
import { clearToken } from '@/lib/api';
import GoogleButton from '@/components/GoogleButton';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const ROLE_PREFIX = { customer: '/dashboard', operator: '/operator', admin: '/admin' };

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [show, setShow] = useState(false);
  const [serverError, setServerError] = useState(params.get('error') === 'google' ? 'Google sign-in failed. Please try again.' : '');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(values) {
    setServerError('');
    const { data, error } = await signIn.email({ email: values.email, password: values.password });
    if (error) {
      setServerError(error.status === 401 ? 'Invalid email or password' : error.message || 'Login failed');
      return;
    }
    clearToken();
    const role = data?.user?.role || 'customer';
    toast.success(`Welcome back, ${data?.user?.name?.split(' ')[0] || ''}!`);
    const redirect = params.get('redirect');
    const safe = redirect && redirect.startsWith('/') && !redirect.startsWith('//') && redirect.startsWith(ROLE_PREFIX[role]);
    router.replace(safe ? redirect : ROLE_HOME[role]);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && <div role="alert" className="alert alert-error alert-soft text-sm">{serverError}</div>}
      <div>
        <label className="label-text-sm" htmlFor="email">Email address</label>
        <input id="email" type="email" autoComplete="email" className={`input input-bordered w-full ${errors.email ? 'input-error' : ''}`} placeholder="you@example.com" {...register('email')} />
        {errors.email && <p className="field-error">{errors.email.message}</p>}
      </div>
      <div>
        <label className="label-text-sm" htmlFor="password">Password</label>
        <label className={`input input-bordered flex w-full items-center gap-2 ${errors.password ? 'input-error' : ''}`}>
          <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="grow" placeholder="••••••••" {...register('password')} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="text-base-content/50">
            {show ? <FiEyeOff /> : <FiEye />}
          </button>
        </label>
        {errors.password && <p className="field-error">{errors.password.message}</p>}
      </div>
      <button className="btn btn-primary w-full" disabled={isSubmitting}>
        {isSubmitting && <span className="loading loading-spinner loading-sm" />} Login
      </button>
      <div className="divider text-xs text-base-content/50">OR</div>
      <GoogleButton />
      <p className="text-center text-sm text-base-content/70">
        New to EcoCycle? <Link href="/register" className="font-semibold text-primary">Create an account</Link>
      </p>
    </form>
  );
}
