'use client';
import Link from 'next/link';
import { useState } from 'react';
import { FiEye } from 'react-icons/fi';
import { useApi } from '@/hooks/useApi';
import { PageHeader, ErrorState, EmptyState, Pagination, Modal } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { money, dateTime, kg, PAYMENT_META } from '@/lib/format';

function PaymentDetails({ id }) {
  const { data: p, loading, error } = useApi(`/api/customer/payments/${id}`);
  if (loading) return <div className="skeleton h-48 w-full" />;
  if (error) return <ErrorState error={error} />;
  const rows = [
    ['Request number', p.requestNumber],
    ['Transaction ID', p.transactionId || '—'],
    ['Checkout session', p.sessionId],
    ['Amount', `${money(p.amount)} (${p.currency.toUpperCase()})`],
    ['Payment method', p.method || '—'],
    ['Gateway', 'Stripe'],
    ['Status', PAYMENT_META[p.status]?.label],
    ['Created', dateTime(p.createdAt)],
    ['Paid at', dateTime(p.paidAt)],
  ];
  return (
    <div>
      <dl className="divide-y divide-base-200 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[140px_1fr] gap-3 py-2">
            <dt className="text-base-content/50">{k}</dt>
            <dd className="break-all font-medium text-neutral">{v}</dd>
          </div>
        ))}
        {p.failureReason && <div className="py-2 text-error">{p.failureReason}</div>}
      </dl>
      {p.request?.items && (
        <div className="mt-4 rounded-xl bg-base-200 p-3 text-sm">
          <p className="mb-2 font-semibold">Fee breakdown</p>
          {p.request.items.map((i, idx) => (
            <p key={idx} className="flex justify-between"><span>{i.categoryName} · {kg(i.actualWeight)} × {money(i.unitPrice)}</span><span>{money(i.actualWeight * i.unitPrice)}</span></p>
          ))}
        </div>
      )}
      <div className="modal-action">
        <Link href={`/dashboard/requests/${p.request?._id || p.request}`} className="btn btn-primary btn-sm">View request</Link>
      </div>
    </div>
  );
}

export default function PaymentsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(null);
  const { data, meta, loading, error, reload } = useApi(`/api/customer/payments?page=${page}&limit=10${status ? `&status=${status}` : ''}`);

  return (
    <>
      <PageHeader
        title="Payment history"
        subtitle="All your payment transactions."
        actions={
          <select className="select select-bordered" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by payment status">
            <option value="">All statuses</option>
            {['PAID', 'PENDING', 'FAILED', 'CANCELLED'].map((s) => <option key={s} value={s}>{PAYMENT_META[s].label}</option>)}
          </select>
        }
      />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <TableSkeleton />
      ) : !data?.length ? (
        <EmptyState title="No payments yet" message="Payments appear here once you pay for a completed collection." />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead><tr><th>Request no.</th><th>Transaction ID</th><th className="text-right">Amount</th><th>Method</th><th>Date</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p._id} className="hover">
                  <td className="font-mono text-sm font-semibold">{p.requestNumber}</td>
                  <td className="max-w-40 truncate font-mono text-xs">{p.transactionId || '—'}</td>
                  <td className="text-right font-medium">{money(p.amount)}</td>
                  <td className="text-sm">{p.method || 'Card (Stripe)'}</td>
                  <td className="whitespace-nowrap text-sm">{dateTime(p.paidAt || p.createdAt)}</td>
                  <td><span className={`badge badge-sm ${PAYMENT_META[p.status]?.cls}`}>{PAYMENT_META[p.status]?.label}</span></td>
                  <td><button className="btn btn-ghost btn-sm" onClick={() => setOpen(p._id)}><FiEye /> Details</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={setPage} />
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title="Transaction details">
        {open && <PaymentDetails id={open} />}
      </Modal>
    </>
  );
}
