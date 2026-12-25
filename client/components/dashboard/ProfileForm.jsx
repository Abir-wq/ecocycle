'use client';
import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import { date } from '@/lib/format';
import { PageHeader, ErrorState } from '@/components/ui/Common';
import { BlockSkeleton } from '@/components/ui/Skeletons';
import ImageUpload from '@/components/ui/ImageUpload';
import { Avatar } from '@/components/UserMenu';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number'),
  address: z.string().trim().max(250).optional(),
  image: z.string().optional(),
});

const pwSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number'),
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export default function ProfileForm() {
  const { data, loading, error, reload, setData } = useApi('/api/profile');
  const { register, handleSubmit, reset, control, formState: { errors, isSubmitting, isDirty } } = useForm({ resolver: zodResolver(schema) });
  const pw = useForm({ resolver: zodResolver(pwSchema) });

  useEffect(() => {
    if (data) reset({ name: data.name || '', phone: data.phone || '', address: data.address || '', image: data.image || '' });
  }, [data, reset]);

  async function onSubmit(v) {
    try {
      const res = await api('/api/profile', { method: 'PATCH', body: v });
      setData(res.data);
      await authClient.getSession({ query: { disableCookieCache: true } });
      toast.success('Profile updated');
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function changePassword(v) {
    const { error: err } = await authClient.changePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword, revokeOtherSessions: true });
    if (err) return toast.error(err.message || 'Could not change password');
    toast.success('Password changed');
    pw.reset();
  }

  if (loading) return <BlockSkeleton className="h-96" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="max-w-4xl">
      <PageHeader title="My profile" subtitle="Manage your personal information. Email address and role cannot be changed." />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="card-soft h-fit p-6 text-center">
          <div className="flex justify-center"><Avatar user={data} size="w-24" /></div>
          <h2 className="mt-4 text-lg font-semibold text-neutral">{data.name}</h2>
          <p className="break-all text-sm text-base-content/60">{data.email}</p>
          <span className="badge badge-primary badge-soft mt-3 capitalize">{data.role}</span>
          <p className="mt-4 text-xs text-base-content/50">Member since {date(data.createdAt)}</p>
        </div>
        <div className="space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} className="card-soft space-y-4 p-6" noValidate>
            <h3 className="font-semibold text-neutral">Personal information</h3>
            <div>
              <span className="label-text-sm">Profile photo (optional)</span>
              <Controller name="image" control={control} render={({ field }) => (
                <ImageUpload compact folder="profiles" value={field.value} onChange={(u) => field.onChange(u)} label="Upload" />
              )} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text-sm" htmlFor="pname">Full name</label>
                <input id="pname" className={`input input-bordered w-full ${errors.name ? 'input-error' : ''}`} {...register('name')} />
                {errors.name && <p className="field-error">{errors.name.message}</p>}
              </div>
              <div>
                <label className="label-text-sm" htmlFor="pphone">Phone</label>
                <input id="pphone" className={`input input-bordered w-full ${errors.phone ? 'input-error' : ''}`} {...register('phone')} />
                {errors.phone && <p className="field-error">{errors.phone.message}</p>}
              </div>
            </div>
            <div>
              <label className="label-text-sm" htmlFor="pemail">Email</label>
              <input id="pemail" className="input input-bordered w-full" value={data.email} disabled readOnly />
            </div>
            <div>
              <label className="label-text-sm" htmlFor="paddr">Default address (optional)</label>
              <textarea id="paddr" rows={2} className="textarea textarea-bordered w-full" {...register('address')} />
            </div>
            <div className="flex justify-end">
              <button className="btn btn-primary" disabled={isSubmitting || !isDirty}>
                {isSubmitting && <span className="loading loading-spinner loading-sm" />} Save changes
              </button>
            </div>
          </form>

          <form onSubmit={pw.handleSubmit(changePassword)} className="card-soft space-y-4 p-6" noValidate>
            <h3 className="font-semibold text-neutral">Change password</h3>
            <p className="-mt-2 text-xs text-base-content/50">Only for email/password accounts. Google accounts sign in through Google.</p>
            <div className="grid gap-4 sm:grid-cols-3">
              {[['currentPassword', 'Current password'], ['newPassword', 'New password'], ['confirm', 'Confirm new']].map(([n, l]) => (
                <div key={n}>
                  <label className="label-text-sm" htmlFor={n}>{l}</label>
                  <input id={n} type="password" className={`input input-bordered w-full ${pw.formState.errors[n] ? 'input-error' : ''}`} {...pw.register(n)} />
                  {pw.formState.errors[n] && <p className="field-error">{pw.formState.errors[n].message}</p>}
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button className="btn btn-outline" disabled={pw.formState.isSubmitting}>
                {pw.formState.isSubmitting && <span className="loading loading-spinner loading-sm" />} Update password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
