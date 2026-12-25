'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { useApi, useDebounced } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { PageHeader, ErrorState, EmptyState, Pagination, Modal, ConfirmDialog } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { ActiveBadge } from '@/components/ui/Badges';
import AdminToolbar from '@/components/dashboard/AdminToolbar';
import { toQuery } from '@/components/dashboard/RequestFilters';

/**
 * Generic admin CRUD page for simple entities (service areas, recycling centers).
 * `fields`: [{ name, label, type: 'text'|'textarea'|'tags', required, min, placeholder }]
 * `columns`: [{ label, render(item) }]
 */
export default function SimpleCrudPage({ title, subtitle, endpoint, singular, fields, columns, sorts, defaultSort = 'name' }) {
  const [f, setF] = useState({ search: '', status: '', sort: defaultSort, page: 1 });
  const search = useDebounced(f.search);
  const { data, meta, loading, error, reload } = useApi(`${endpoint}?${toQuery({ ...f, search, limit: 10 })}`);
  const [editing, setEditing] = useState(null); // {} for create, item for edit
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  function open(item) {
    setEditing(item || {});
    setErrors({});
    setValues(
      Object.fromEntries([
        ...fields.map((fl) => [fl.name, fl.type === 'tags' ? (item?.[fl.name] || []).join(', ') : item?.[fl.name] ?? '']),
        ['isActive', item?.isActive ?? true],
      ])
    );
  }

  function validate() {
    const e = {};
    fields.forEach((fl) => {
      const v = String(values[fl.name] ?? '').trim();
      if (fl.required && !v) e[fl.name] = `${fl.label} is required`;
      else if (fl.min && v && v.length < fl.min) e[fl.name] = `${fl.label} must be at least ${fl.min} characters`;
    });
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function save(ev) {
    ev.preventDefault();
    if (!validate()) return;
    const body = { ...values };
    fields.filter((fl) => fl.type === 'tags').forEach((fl) => (body[fl.name] = String(body[fl.name] || '').split(',').map((s) => s.trim()).filter(Boolean)));
    setSaving(true);
    try {
      const res = editing._id ? await api(`${endpoint}/${editing._id}`, { method: 'PATCH', body }) : await api(endpoint, { method: 'POST', body });
      toast.success(res.message);
      setEditing(null);
      reload(true);
    } catch (e) {
      toast.error(e.message);
      if (e.errors) setErrors(e.errors);
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item) {
    try {
      await api(`${endpoint}/${item._id}`, { method: 'PATCH', body: { isActive: !item.isActive } });
      toast.success(item.isActive ? `${singular} deactivated` : `${singular} activated`);
      reload(true);
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await api(`${endpoint}/${del._id}`, { method: 'DELETE' });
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
        title={title}
        subtitle={subtitle}
        actions={
          <button className="btn btn-primary" onClick={() => open(null)}>
            <FiPlus /> New {singular.toLowerCase()}
          </button>
        }
      />
      <AdminToolbar value={f} onChange={setF} placeholder={`Search ${title.toLowerCase()}`} sorts={sorts} />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <TableSkeleton />
      ) : !data?.length ? (
        <EmptyState title={`No ${title.toLowerCase()} found`} />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.label} className={c.className}>{c.label}</th>
                ))}
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item._id} className="hover">
                  {columns.map((c) => (
                    <td key={c.label} className={c.className}>{c.render(item)}</td>
                  ))}
                  <td>
                    <label className="flex cursor-pointer items-center gap-2">
                      <input type="checkbox" className="toggle toggle-success toggle-sm" checked={item.isActive} onChange={() => toggle(item)} aria-label="Toggle active" />
                      <ActiveBadge active={item.isActive} />
                    </label>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button className="btn btn-ghost btn-sm btn-square" onClick={() => open(item)} aria-label="Edit"><FiEdit2 /></button>
                      <button className="btn btn-ghost btn-sm btn-square text-error" onClick={() => setDel(item)} aria-label="Delete"><FiTrash2 /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={(page) => setF({ ...f, page })} />

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?._id ? `Edit ${singular.toLowerCase()}` : `New ${singular.toLowerCase()}`}>
        {editing && (
          <form onSubmit={save} className="space-y-4" noValidate>
            {fields.map((fl) => (
              <div key={fl.name}>
                <label className="label-text-sm" htmlFor={`f-${fl.name}`}>{fl.label}{fl.required && ' *'}</label>
                {fl.type === 'textarea' ? (
                  <textarea id={`f-${fl.name}`} rows={3} className={`textarea textarea-bordered w-full ${errors[fl.name] ? 'textarea-error' : ''}`} placeholder={fl.placeholder} value={values[fl.name]} onChange={(e) => setValues({ ...values, [fl.name]: e.target.value })} />
                ) : (
                  <input id={`f-${fl.name}`} className={`input input-bordered w-full ${errors[fl.name] ? 'input-error' : ''}`} placeholder={fl.placeholder} value={values[fl.name]} onChange={(e) => setValues({ ...values, [fl.name]: e.target.value })} />
                )}
                {errors[fl.name] && <p className="field-error">{errors[fl.name]}</p>}
              </div>
            ))}
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" className="toggle toggle-primary" checked={values.isActive} onChange={(e) => setValues({ ...values, isActive: e.target.checked })} />
              <span className="text-sm">Active</span>
            </label>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving}>
                {saving && <span className="loading loading-spinner loading-sm" />} Save
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(del)}
        onClose={() => setDel(null)}
        onConfirm={remove}
        loading={busy}
        title={`Delete ${singular.toLowerCase()}?`}
        confirmText="Delete"
        message={`"${del?.name}" will be permanently deleted. Items already used in collection records cannot be deleted; deactivate them instead.`}
      />
    </>
  );
}
