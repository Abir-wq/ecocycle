'use client';
import { FiSearch } from 'react-icons/fi';
import { STATUSES, STATUS_META, PAYMENT_META } from '@/lib/format';

/** Search + status / payment filters + sort used by all request tables. */
export default function RequestFilters({ value, onChange, placeholder = 'Search by request number', showPayment = false, statuses = STATUSES, extra }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value, page: 1 });
  return (
    <div className="card-soft mb-4 flex flex-col gap-3 p-4 md:flex-row md:flex-wrap md:items-center">
      <label className="input input-bordered flex w-full items-center gap-2 md:w-auto md:min-w-60 md:flex-1">
        <FiSearch className="text-base-content/50" />
        <input type="search" className="grow" placeholder={placeholder} value={value.search} onChange={set('search')} aria-label="Search" />
      </label>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <select className="select select-bordered w-full sm:w-44" value={value.status} onChange={set('status')} aria-label="Filter by status">
          <option value="">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
        </select>
        {showPayment && (
          <select className="select select-bordered w-full sm:w-40" value={value.paymentStatus} onChange={set('paymentStatus')} aria-label="Filter by payment status">
            <option value="">All payments</option>
            {['UNPAID', 'PENDING', 'PAID', 'FAILED'].map((s) => <option key={s} value={s}>{PAYMENT_META[s].label}</option>)}
          </select>
        )}
        <select className="select select-bordered w-full sm:w-44" value={value.sort} onChange={set('sort')} aria-label="Sort">
          <option value="-createdAt">Newest first</option>
          <option value="createdAt">Oldest first</option>
          <option value="pickup.preferredDate">Pickup date ↑</option>
          <option value="-pickup.preferredDate">Pickup date ↓</option>
          <option value="-estimatedFee">Highest fee</option>
        </select>
        {extra}
      </div>
    </div>
  );
}

export function toQuery(f, base = {}) {
  const p = new URLSearchParams();
  Object.entries({ ...base, ...f }).forEach(([k, v]) => v !== '' && v != null && p.set(k, v));
  return p.toString();
}
