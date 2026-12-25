'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiEye, FiRefreshCw } from 'react-icons/fi';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { date } from '@/lib/format';
import { PageHeader, ErrorState, EmptyState, Pagination, Modal, ConfirmDialog } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { ActiveBadge } from '@/components/ui/Badges';
import ImageUpload from '@/components/ui/ImageUpload';
import AdminToolbar from '@/components/dashboard/AdminToolbar';
import { toQuery } from '@/components/dashboard/RequestFilters';
import { Avatar } from '@/components/UserMenu';

const phone = z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number');
const createSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().email('Enter a valid email'),
  phone,
  password: z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number'),
  image: z.string().optional(),
});
const editSchema = z.object({ name: z.string().trim().min(2, 'Full name is required').max(80), phone, image: z.string().optional() });

function genPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const arr = crypto.getRandomValues(new Uint32Array(10));
  return `${Array.from(arr, (n) => chars[n % chars.length]).join('')}#7`;
}

function OperatorForm({ initial, onSaved, onCancel }) {
  const editing = Boolean(initial);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(editing ? editSchema : createSchema),
    defaultValues: { name: initial?.name || '', email: initial?.email || '', phone: initial?.phone || '', password: '', image: initial?.image || '' },
  });

  async function onSubmit(v) {
    try {
      const res = editing
        ? await api(`/api/admin/operators/${initial._id}`, { method: 'PATCH', body: { name: v.name, phone: v.phone, image: v.image } })
        : await api('/api/admin/operators', { method: 'POST', body: v });
      toast.success(res.message);
      onSaved();
    } catch (e) {
      toast.error(e.message);
    }
  }

  const cls = (e) => `input input-bordered w-full ${e ? 'input-error' : ''}`;
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div>
        <span className="label-text-sm">Profile photo (optional)</span>
        <Controller name="image" control={control} render={({ field }) => <ImageUpload compact folder="profiles" value={field.value} onChange={field.onChange} label="Upload" />} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label-text-sm" htmlFor="oname">Full name *</label>
          <input id="oname" className={cls(errors.name)} {...register('name')} />
          {errors.name && <p className="field-error">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label-text-sm" htmlFor="ophone">Phone number *</label>
          <input id="ophone" className={cls(errors.phone)} {...register('phone')} />
          {errors.phone && <p className="field-error">{errors.phone.message}</p>}
        </div>
      </div>
      <div>
        <label className="label-text-sm" htmlFor="oemail">Email *</label>
        <input id="oemail" type="email" className={cls(errors.email)} disabled={editing} {...register('email')} />
        {errors.email && <p className="field-error">{errors.email.message}</p>}
      </div>
      {!editing && (
        <div>
          <label className="label-text-sm" htmlFor="opw">Temporary password *</label>
          <div className="join w-full">
            <input id="opw" className={`${cls(errors.password)} join-item font-mono`} {...register('password')} />
            <button type="button" className="btn join-item" onClick={() => setValue('password', genPassword(), { shouldValidate: true })} aria-label="Generate password">
              <FiRefreshCw /> Generate
            </button>
          </div>
          {errors.password && <p className="field-error">{errors.password.message}</p>}
          <p className="mt-1 text-xs text-base-content/50">Share it with the operator securely; they can change it from their profile.</p>
        </div>
      )}
      <div className="modal-action">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting && <span className="loading loading-spinner loading-sm" />} {editing ? 'Save changes' : 'Create operator'}
        </button>
      </div>
    </form>
  );
}

export default function AdminOperators() {
  const [f, setF] = useState({ search: '', status: '', sort: '-createdAt', page: 1 });
  const search = useDebounced(f.search);
  const { data, meta, loading, error, reload } = useApi(`/api/admin/operators?${toQuery({ ...f, search, limit: 10 })}`);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [deact, setDeact] = useState(null);
  const [busy, setBusy] = useState(false);

  async function setActive(op, isActive) {
    setBusy(true);
    try {
      const res = await api(`/api/admin/operators/${op._id}`, { method: 'PATCH', body: { isActive } });
      toast.success(res.message);
      setDeact(null);
      reload(true);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await api(`/api/admin/operators/${del._id}`, { method: 'DELETE' });
      toast.success(res.message);
      setDel(null);
      reload(true);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Operators"
        subtitle="Only admins can create operator accounts."
        actions={
          <button className="btn btn-primary" onClick={() => setForm({})}>
            <FiPlus /> New operator
          </button>
        }
      />
      <AdminToolbar value={f} onChange={setF} placeholder="Search name, email or phone" sorts={[['-createdAt', 'Newest'], ['createdAt', 'Oldest'], ['name', 'Name A–Z']]} />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <TableSkeleton />
      ) : !data?.length ? (
        <EmptyState title="No operators found" message="Create an operator account to start assigning pickups." />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Operator</th>
                <th>Phone</th>
                <th className="text-right">Assigned</th>
                <th className="text-right">Active jobs</th>
                <th className="text-right">Completed</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((o) => (
                <tr key={o._id} className="hover">
                  <td>
                    <div className="flex items-center gap-3">
                      <Avatar user={o} size="w-9" />
                      <div>
                        <p className="font-semibold text-neutral">{o.name}</p>
                        <p className="text-xs text-base-content/50">{o.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-sm">{o.phone}</td>
                  <td className="text-right">{o.stats.total}</td>
                  <td className="text-right">{o.stats.active}</td>
                  <td className="text-right">{o.stats.completed}</td>
                  <td>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input type="checkbox" className="toggle toggle-success toggle-sm" checked={o.isActive} onChange={() => (o.isActive ? setDeact(o) : setActive(o, true))} aria-label="Toggle active" />
                      <ActiveBadge active={o.isActive} />
                    </label>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/operators/${o._id}`} className="btn btn-ghost btn-sm btn-square" aria-label="View details"><FiEye /></Link>
                      <button className="btn btn-ghost btn-sm btn-square" onClick={() => setForm(o)} aria-label="Edit"><FiEdit2 /></button>
                      <button className="btn btn-ghost btn-sm btn-square text-error" onClick={() => setDel(o)} aria-label="Delete"><FiTrash2 /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={(page) => setF({ ...f, page })} />

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? 'Edit operator' : 'Create operator account'}>
        {form && (
          <OperatorForm
            initial={form._id ? form : null}
            onCancel={() => setForm(null)}
            onSaved={() => {
              setForm(null);
              reload(true);
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deact)}
        onClose={() => setDeact(null)}
        onConfirm={() => setActive(deact, false)}
        loading={busy}
        title="Deactivate operator?"
        confirmText="Deactivate"
        message={`${deact?.name} will be signed out and can no longer log in or receive new assignments. Existing records are kept.`}
      />
      <ConfirmDialog
        open={Boolean(del)}
        onClose={() => setDel(null)}
        onConfirm={remove}
        loading={busy}
        title="Delete operator?"
        confirmText="Delete"
        message={
          del?.stats?.total > 0
            ? `${del.name} has ${del.stats.total} collection record(s) and cannot be deleted. Deactivate the account instead.`
            : `${del?.name}'s account will be permanently deleted. Joined ${date(del?.createdAt)}.`
        }
      />
    </>
  );
}
