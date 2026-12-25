'use client';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FiPlusCircle, FiEye } from 'react-icons/fi';
import { useApi, useDebounced } from '@/hooks/useApi';
import { PageHeader, ErrorState, EmptyState, Pagination } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { StatusBadge, PaymentBadge } from '@/components/ui/Badges';
import RequestFilters, { toQuery } from '@/components/dashboard/RequestFilters';
import { money, kg, date } from '@/lib/format';

function RequestsList() {
  const params = useSearchParams();
  const [f, setF] = useState({ search: '', status: params.get('status') || '', sort: '-createdAt', page: 1 });
  const search = useDebounced(f.search);
  const { data, meta, loading, error, reload } = useApi(`/api/customer/requests?${toQuery({ ...f, search, limit: 10 })}`);

  return (
    <>
      <PageHeader title="My collection requests" subtitle="Track, view and manage all your pickup requests." actions={<Link href="/dashboard/request-pickup" className="btn btn-primary"><FiPlusCircle /> New request</Link>} />
      <RequestFilters value={f} onChange={setF} />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <TableSkeleton />
      ) : !data?.length ? (
        <EmptyState title="No requests found" message={f.search || f.status ? 'Try changing your filters.' : 'You have not requested any pickups yet.'} />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Request no.</th><th>Date</th><th>Categories</th><th className="text-right">Weight</th><th>Pickup</th><th>Status</th><th>Payment</th><th className="text-right">Fee</th><th /></tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r._id} className="hover">
                  <td className="font-mono text-sm font-semibold">{r.requestNumber}</td>
                  <td className="whitespace-nowrap text-sm">{date(r.createdAt)}</td>
                  <td className="max-w-44 truncate text-sm">{r.items.map((i) => i.categoryName).join(', ')}</td>
                  <td className="whitespace-nowrap text-right text-sm">{kg(r.items.reduce((s, i) => s + (i.actualWeight ?? i.estimatedWeight), 0))}</td>
                  <td className="whitespace-nowrap text-sm">{date(r.schedule?.date || r.pickup.preferredDate)}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td><PaymentBadge status={r.paymentStatus} /></td>
                  <td className="whitespace-nowrap text-right text-sm font-medium">{money(r.finalFee ?? r.estimatedFee)}</td>
                  <td>
                    <Link href={`/dashboard/requests/${r._id}`} className="btn btn-ghost btn-sm" aria-label={`View ${r.requestNumber}`}>
                      <FiEye /> View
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
      <RequestsList />
    </Suspense>
  );
}
