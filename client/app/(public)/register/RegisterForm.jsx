'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { signUp } from '@/lib/auth-client';
import { clearToken } from '@/lib/api';
import GoogleButton from '@/components/GoogleButton';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number, e.g. +880 1712-345678'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(64)
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirm: z.string(),
    agree: z.literal(true, { message: 'You must accept the terms' }),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

function Field({ id, label, error, children }) {
  return (
    <div>
      <label className="label-text-sm" htmlFor={id}>{label}</label>
      {children}
      {error && <p className="field-error">{error.message}</p>}
    </div>
  );
}

export default function RegisterForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  async function onSubmit(v) {
    setServerError('');
    // Role is never sent: the server always creates Customer accounts.
    const { error } = await signUp.email({ name: v.name, email: v.email, password: v.password, phone: v.phone });
    if (error) {
      const msg = error.code === 'USER_ALREADY_EXISTS' || error.status === 422 ? 'An account with this email already exists' : error.message || 'Registration failed';
      setServerError(msg);
      return;
    }
    clearToken();
    toast.success('Account created! Welcome to EcoCycle.');
    router.replace('/dashboard');
    router.refresh();
  }

  const cls = (e) => `input input-bordered w-full ${e ? 'input-error' : ''}`;
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && <div role="alert" className="alert alert-error alert-soft text-sm">{serverError}</div>}
      <Field id="name" label="Full name" error={errors.name}>
        <input id="name" autoComplete="name" className={cls(errors.name)} placeholder="Nusrat Jahan" {...register('name')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="email" label="Email address" error={errors.email}>
          <input id="email" type="email" autoComplete="email" className={cls(errors.email)} placeholder="you@example.com" {...register('email')} />
        </Field>
        <Field id="phone" label="Phone number" error={errors.phone}>
          <input id="phone" type="tel" autoComplete="tel" className={cls(errors.phone)} placeholder="+880 1712-345678" {...register('phone')} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="password" label="Password" error={errors.password}>
          <label className={`input input-bordered flex w-full items-center gap-2 ${errors.password ? 'input-error' : ''}`}>
            <input id="password" type={show ? 'text' : 'password'} autoComplete="new-password" className="grow" {...register('password')} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label="Toggle password visibility" className="text-base-content/50">{show ? <FiEyeOff /> : <FiEye />}</button>
          </label>
        </Field>
        <Field id="confirm" label="Confirm password" error={errors.confirm}>
          <input id="confirm" type={show ? 'text' : 'password'} autoComplete="new-password" className={cls(errors.confirm)} {...register('confirm')} />
        </Field>
      </div>
      <div>
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" className="checkbox checkbox-primary checkbox-sm mt-0.5" {...register('agree')} />
          <span>I agree to the <Link href="/terms" className="text-primary underline">Terms</Link> and <Link href="/privacy" className="text-primary underline">Privacy Policy</Link></span>
        </label>
        {errors.agree && <p className="field-error">{errors.agree.message}</p>}
      </div>
      <button className="btn btn-primary w-full" disabled={isSubmitting}>
        {isSubmitting && <span className="loading loading-spinner loading-sm" />} Create account
      </button>
      <div className="divider text-xs text-base-content/50">OR</div>
      <GoogleButton label="Sign up with Google" />
      <p className="text-center text-sm text-base-content/70">
        Already have an account? <Link href="/login" className="font-semibold text-primary">Login</Link>
      </p>
    </form>
  );
}
