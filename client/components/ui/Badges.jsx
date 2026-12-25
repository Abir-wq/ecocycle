import { STATUS_META, PAYMENT_META } from '@/lib/format';

export function StatusBadge({ status, className = '' }) {
  const m = STATUS_META[status] || { label: status, cls: 'badge-ghost' };
  return <span className={`badge badge-sm whitespace-nowrap font-medium ${m.cls} ${className}`}>{m.label}</span>;
}

export function PaymentBadge({ status, className = '' }) {
  const m = PAYMENT_META[status] || { label: status, cls: 'badge-ghost' };
  return <span className={`badge badge-sm badge-outline whitespace-nowrap font-medium ${m.cls} ${className}`}>{m.label}</span>;
}

export function ActiveBadge({ active }) {
  return <span className={`badge badge-sm font-medium ${active ? 'badge-success badge-soft' : 'badge-ghost'}`}>{active ? 'Active' : 'Inactive'}</span>;
}
