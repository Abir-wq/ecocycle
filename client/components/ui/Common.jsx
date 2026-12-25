'use client';
import { useEffect, useRef } from 'react';
import { FiAlertTriangle, FiInbox, FiChevronLeft, FiChevronRight, FiRefreshCw } from 'react-icons/fi';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="dash-title">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-base-content/60">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = 'primary', hint }) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    secondary: 'bg-secondary/10 text-secondary',
    accent: 'bg-accent/20 text-amber-700',
    info: 'bg-info/10 text-info',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/15 text-amber-700',
    error: 'bg-error/10 text-error',
    neutral: 'bg-neutral/10 text-neutral',
  };
  return (
    <div className="card-soft flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      {Icon && (
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-xl ${tones[tone]}`}>
          <Icon />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-sm leading-snug text-base-content/60">{label}</p>
        <p className="font-display text-2xl font-bold text-neutral">{value}</p>
        {hint && <p className="text-xs text-base-content/50">{hint}</p>}
      </div>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message, action }) {
  return (
    <div className="card-soft flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-base-200 text-2xl text-base-content/40">
        <FiInbox />
      </div>
      <h3 className="mt-4 font-semibold text-neutral">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-base-content/60">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const denied = error?.status === 403;
  return (
    <div role="alert" className="alert alert-error alert-soft">
      <FiAlertTriangle className="text-lg" />
      <span>{denied ? 'You do not have access to this resource.' : error?.message || 'Something went wrong.'}</span>
      {onRetry && (
        <button className="btn btn-sm" onClick={() => onRetry()}>
          <FiRefreshCw /> Retry
        </button>
      )}
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  const { page, pages, total, limit } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  const nums = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) nums.push(p);
  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-base-content/60">
        Showing {from}–{to} of {total}
      </p>
      <div className="join">
        <button className="btn join-item btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <FiChevronLeft />
        </button>
        {nums.map((p) => (
          <button key={p} className={`btn join-item btn-sm ${p === page ? 'btn-primary' : ''}`} onClick={() => onPage(p)}>
            {p}
          </button>
        ))}
        <button className="btn join-item btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <FiChevronRight />
        </button>
      </div>
    </div>
  );
}

/** Accessible modal built on <dialog>. */
export function Modal({ open, onClose, title, children, size = 'max-w-lg' }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal modal-bottom sm:modal-middle" onClose={onClose} onCancel={onClose}>
      <div className={`modal-box w-full ${size}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="font-display text-lg font-bold text-neutral">{title}</h3>
          <button className="btn btn-circle btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {open && children}
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmText = 'Confirm', danger = true, loading, children }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="max-w-md">
      <div className="flex gap-3">
        <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${danger ? 'bg-error/10 text-error' : 'bg-primary/10 text-primary'}`}>
          <FiAlertTriangle />
        </div>
        <div className="text-sm text-base-content/70">{message}</div>
      </div>
      {children}
      <div className="modal-action">
        <button className="btn btn-ghost" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button className={`btn ${danger ? 'btn-error' : 'btn-primary'}`} onClick={onConfirm} disabled={loading}>
          {loading && <span className="loading loading-spinner loading-sm" />}
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-base-content/60">
      <span className="loading loading-spinner loading-md text-primary" /> {label}
    </div>
  );
}
