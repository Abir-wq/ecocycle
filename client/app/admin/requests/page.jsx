'use client';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FiEye } from 'react-icons/fi';
import { useApi, useDebounced } from '@/hooks/useApi';
import { PageHeader, ErrorState, EmptyState, Pagination } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { StatusBadge, PaymentBadge } from '@/components/ui/Badges';
import RequestFilters, { toQuery } from '@/components/dashboard/RequestFilters';
import { money, kg, date } from '@/lib/format';

function AdminRequestsList() {
  const params = useSearchParams();
  const [f, setF] = useState({ search: '', status: params.get('status') || '', paymentStatus: '', sort: '-createdAt', page: 1, from: '', to: '' });
  const search = useDebounced(f.search);
  const { data, meta, loading, error, reload } = useApi(`/api/admin/requests?${toQuery({ ...f, search, limit: 12 })}`);

  const dateRange = (
    <>
      <input type="date" className="input input-bordered w-full sm:w-40" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, page: 1 })} aria-label="From date" />
      <input type="date" className="input input-bordered w-full sm:w-40" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value, page: 1 })} aria-label="To date" />
    </>
  );

  return (
    <>
      <PageHeader title="Collection requests" subtitle="Review, approve, assign, reject and track every request." />
      <RequestFilters value={f} onChange={setF} showPayment placeholder="Search request number or customer name" extra={dateRange} />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <TableSkeleton rows={8} cols={7} />
      ) : !data?.length ? (
        <EmptyState title="No requests found" message="Try changing the search or filters." />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Request no.</th>
                <th>Customer</th>
                <th>Area</th>
                <th>Categories</th>
                <th className="text-right">Weight</th>
                <th>Operator</th>
                <th>Status</th>
                <th>Payment</th>
                <th className="text-right">Fee</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r._id} className="hover">
                  <td>
                    <p className="font-mono text-sm font-semibold">{r.requestNumber}</p>
                    <p className="text-xs text-base-content/50">{date(r.createdAt)}</p>
                  </td>
                  <td className="text-sm">
                    {r.customerInfo?.name}
                    <p className="text-xs text-base-content/50">{r.customerInfo?.phone}</p>
                  </td>
                  <td className="text-sm">{r.pickup.areaName}</td>
                  <td className="max-w-36 truncate text-sm">{r.items.map((i) => i.categoryName).join(', ')}</td>
                  <td className="whitespace-nowrap text-right text-sm">{kg(r.items.reduce((s, i) => s + (i.actualWeight ?? i.estimatedWeight), 0))}</td>
                  <td className="text-sm">{r.operatorInfo?.name || <span className="text-base-content/40">—</span>}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td><PaymentBadge status={r.paymentStatus} /></td>
                  <td className="whitespace-nowrap text-right text-sm font-medium">{money(r.finalFee ?? r.estimatedFee)}</td>
                  <td>
                    <Link href={`/admin/requests/${r._id}`} className="btn btn-ghost btn-sm" aria-label={`Open ${r.requestNumber}`}>
                      <FiEye /> Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={meta} onPage={(page) => setF({ ...f, page })} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <AdminRequestsList />
    </Suspense>
  );
}
