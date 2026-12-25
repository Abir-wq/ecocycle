'use client';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiEye } from 'react-icons/fi';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { money, date } from '@/lib/format';
import { PageHeader, ErrorState, EmptyState, Pagination, Modal, ConfirmDialog } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { ActiveBadge } from '@/components/ui/Badges';
import ImageUpload from '@/components/ui/ImageUpload';
import AdminToolbar from '@/components/dashboard/AdminToolbar';
import { toQuery } from '@/components/dashboard/RequestFilters';

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(600),
  image: z.string().min(1, 'Category image is required'),
  pricePerKg: z.coerce.number({ message: 'Price is required' }).positive('Price must be greater than 0').max(100000),
  examples: z.string().max(600).optional(),
  isActive: z.boolean(),
});

function CategoryForm({ initial, onSaved, onCancel }) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name || '',
      description: initial?.description || '',
      image: initial?.image || '',
      pricePerKg: initial?.pricePerKg ?? '',
      examples: (initial?.examples || []).join(', '),
      isActive: initial?.isActive ?? true,
    },
  });

  async function onSubmit(v) {
    const body = { ...v, examples: (v.examples || '').split(',').map((s) => s.trim()).filter(Boolean) };
    try {
      const res = initial
        ? await api(`/api/admin/categories/${initial._id}`, { method: 'PATCH', body })
        : await api('/api/admin/categories', { method: 'POST', body });
      toast.success(res.message);
      onSaved();
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div>
        <span className="label-text-sm">Category image *</span>
        <Controller name="image" control={control} render={({ field }) => <ImageUpload folder="categories" required value={field.value} onChange={field.onChange} />} />
        {errors.image && <p className="field-error">{errors.image.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label-text-sm" htmlFor="cname">Name *</label>
          <input id="cname" className={`input input-bordered w-full ${errors.name ? 'input-error' : ''}`} {...register('name')} />
          {errors.name && <p className="field-error">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label-text-sm" htmlFor="cprice">Price per kg (৳) *</label>
          <input id="cprice" type="number" step="0.5" min="0" className={`input input-bordered w-full ${errors.pricePerKg ? 'input-error' : ''}`} {...register('pricePerKg')} />
          {errors.pricePerKg && <p className="field-error">{errors.pricePerKg.message}</p>}
        </div>
      </div>
      <div>
        <label className="label-text-sm" htmlFor="cdesc">Description *</label>
        <textarea id="cdesc" rows={3} className={`textarea textarea-bordered w-full ${errors.description ? 'textarea-error' : ''}`} {...register('description')} />
        {errors.description && <p className="field-error">{errors.description.message}</p>}
      </div>
      <div>
        <label className="label-text-sm" htmlFor="cex">Accepted examples (comma separated)</label>
        <input id="cex" className="input input-bordered w-full" placeholder="PET bottles, Food containers" {...register('examples')} />
      </div>
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="toggle toggle-primary" {...register('isActive')} />
        <span className="text-sm">Active (visible to customers)</span>
      </label>
      {initial && <p className="text-xs text-base-content/50">Price changes apply to new requests only. Existing requests keep their saved prices.</p>}
      <div className="modal-action">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting && <span className="loading loading-spinner loading-sm" />} {initial ? 'Save changes' : 'Create category'}
        </button>
      </div>
    </form>
  );
}

export default function AdminCategories() {
  const [f, setF] = useState({ search: '', status: '', sort: 'name', page: 1 });
  const search = useDebounced(f.search);
  const { data, meta, loading, error, reload } = useApi(`/api/admin/categories?${toQuery({ ...f, search, limit: 10 })}`);
  const [form, setForm] = useState(null); // {mode:'create'} | {mode:'edit', item}
  const [view, setView] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  async function toggle(c) {
    try {
      await api(`/api/admin/categories/${c._id}`, { method: 'PATCH', body: { isActive: !c.isActive } });
      toast.success(c.isActive ? 'Category deactivated' : 'Category activated');
      reload(true);
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await api(`/api/admin/categories/${del._id}`, { method: 'DELETE' });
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
        title="Waste categories"
        subtitle="These categories power the public website, services and customer requests."
        actions={
          <button className="btn btn-primary" onClick={() => setForm({ mode: 'create' })}>
            <FiPlus /> New category
          </button>
        }
      />
      <AdminToolbar
        value={f}
        onChange={setF}
        placeholder="Search categories"
        sorts={[
          ['name', 'Name A–Z'],
          ['-name', 'Name Z–A'],
          ['-pricePerKg', 'Highest price'],
          ['pricePerKg', 'Lowest price'],
          ['-createdAt', 'Newest'],
        ]}
      />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <TableSkeleton />
      ) : !data?.length ? (
        <EmptyState title="No categories" message="Create your first waste category." />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Category</th>
                <th className="text-right">Price / kg</th>
                <th className="text-right">Used in</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c._id} className="hover">
                  <td>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <p className="font-semibold text-neutral">{c.name}</p>
                        <p className="max-w-xs truncate text-xs text-base-content/50">{c.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-right font-medium">{money(c.pricePerKg)}</td>
                  <td className="text-right text-sm">{c.usageCount} requests</td>
                  <td>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input type="checkbox" className="toggle toggle-success toggle-sm" checked={c.isActive} onChange={() => toggle(c)} aria-label="Toggle active" />
                      <ActiveBadge active={c.isActive} />
                    </label>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button className="btn btn-ghost btn-sm btn-square" onClick={() => setView(c)} aria-label="View details"><FiEye /></button>
                      <button className="btn btn-ghost btn-sm btn-square" onClick={() => setForm({ mode: 'edit', item: c })} aria-label="Edit"><FiEdit2 /></button>
                      <button className="btn btn-ghost btn-sm btn-square text-error" onClick={() => setDel(c)} aria-label="Delete"><FiTrash2 /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={(page) => setF({ ...f, page })} />

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?.mode === 'edit' ? 'Edit category' : 'New waste category'} size="max-w-2xl">
        {form && (
          <CategoryForm
            initial={form.item}
            onCancel={() => setForm(null)}
            onSaved={() => {
              setForm(null);
              reload(true);
            }}
          />
        )}
      </Modal>

      <Modal open={Boolean(view)} onClose={() => setView(null)} title={view?.name} size="max-w-xl">
        {view && (
          <div className="space-y-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={view.image} alt="" className="h-48 w-full rounded-xl object-cover" />
            <p className="text-base-content/80">{view.description}</p>
            <div className="grid grid-cols-2 gap-3">
              <p><span className="text-base-content/50">Price:</span> <b>{money(view.pricePerKg)}/kg</b></p>
              <p><span className="text-base-content/50">Status:</span> <ActiveBadge active={view.isActive} /></p>
              <p><span className="text-base-content/50">Slug:</span> {view.slug}</p>
              <p><span className="text-base-content/50">Used in:</span> {view.usageCount} requests</p>
              <p><span className="text-base-content/50">Created:</span> {date(view.createdAt)}</p>
              <p><span className="text-base-content/50">Updated:</span> {date(view.updatedAt)}</p>
            </div>
            {view.examples?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {view.examples.map((e) => <span key={e} className="badge badge-ghost">{e}</span>)}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(del)}
        onClose={() => setDel(null)}
        onConfirm={remove}
        loading={busy}
        title="Delete category?"
        confirmText="Delete"
        message={
          del?.usageCount > 0
            ? `"${del.name}" is used in ${del.usageCount} collection request(s) and cannot be deleted. Deactivate it instead.`
            : `"${del?.name}" will be permanently deleted. This cannot be undone.`
        }
      />
    </>
  );
}
