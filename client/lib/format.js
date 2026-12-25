export const money = (n) =>
  n == null || Number.isNaN(Number(n)) ? '—' : `৳${Number(n).toLocaleString('en-BD', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const kg = (n) => (n == null ? '—' : `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })} kg`);
export const date = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const dateTime = (d) =>
  d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
export const monthLabel = (ym) => {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
};
export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return date(d);
};

export const STATUSES = ['REQUESTED', 'APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED', 'REJECTED', 'CANCELLED'];
export const FLOW = ['REQUESTED', 'APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'];
export const STATUS_META = {
  REQUESTED: { label: 'Requested', cls: 'badge-info', color: '#3b82f6' },
  APPROVED: { label: 'Approved', cls: 'badge-primary', color: '#0d9488' },
  SCHEDULED: { label: 'Scheduled', cls: 'badge-secondary', color: '#8b5cf6' },
  COLLECTED: { label: 'Collected', cls: 'badge-accent', color: '#f59e0b' },
  AWAITING_PAYMENT: { label: 'Awaiting payment', cls: 'badge-warning', color: '#ea580c' },
  PAID: { label: 'Paid', cls: 'badge-success', color: '#16a34a' },
  COMPLETED: { label: 'Completed', cls: 'badge-success', color: '#047857' },
  REJECTED: { label: 'Rejected', cls: 'badge-error', color: '#dc2626' },
  CANCELLED: { label: 'Cancelled', cls: 'badge-ghost', color: '#64748b' },
};
export const PAYMENT_META = {
  UNPAID: { label: 'Unpaid', cls: 'badge-ghost' },
  PENDING: { label: 'Pending', cls: 'badge-warning' },
  PAID: { label: 'Paid', cls: 'badge-success' },
  FAILED: { label: 'Failed', cls: 'badge-error' },
  CANCELLED: { label: 'Cancelled', cls: 'badge-ghost' },
};
export const TIME_SLOTS = ['08:00 - 10:00', '10:00 - 12:00', '12:00 - 14:00', '14:00 - 16:00', '16:00 - 18:00'];
export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
