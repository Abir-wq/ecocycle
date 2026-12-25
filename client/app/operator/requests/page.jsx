'use client';
import Link from 'next/link';
import { useState } from 'react';
import { FiEye } from 'react-icons/fi';
import { useApi, useDebounced } from '@/hooks/useApi';
import { PageHeader, ErrorState, EmptyState, Pagination } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { StatusBadge } from '@/components/ui/Badges';
import RequestFilters, { toQuery } from '@/components/dashboard/RequestFilters';
import { kg, date } from '@/lib/format';

const OP_STATUSES = ['APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED', 'CANCELLED', 'REJECTED'];

export default function OperatorRequests() {
  const [f, setF] = useState({ search: '', status: '', sort: '-createdAt', page: 1 });
  const search = useDebounced(f.search);
  const { data, meta, loading, error, reload } = useApi(`/api/operator/requests?${toQuery({ ...f, search, limit: 10 })}`);
  return (
    <>
      <PageHeader title="My assigned requests" subtitle="Only requests assigned to you by the admin are shown." />
      <RequestFilters value={f} onChange={setF} statuses={OP_STATUSES} placeholder="Search request number or customer name" />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <TableSkeleton />
      ) : !data?.length ? (
        <EmptyState title="No assigned requests" message="New assignments from the admin will appear here." />
      ) : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Request no.</th>
                <th>Customer</th>
                <th>Pickup address</th>
                <th>Preferred date</th>
                <th>Categories</th>
                <th className="text-right">Est. weight</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r._id} className="hover">
                  <td className="font-mono text-sm font-semibold">{r.requestNumber}</td>
                  <td className="text-sm">
                    {r.customerInfo?.name}
                    <p className="text-xs text-base-content/50">{r.customerInfo?.phone}</p>
                  </td>
                  <td className="max-w-52 text-sm">
                    <p className="truncate">{r.pickup.address}</p>
                    <p className="text-xs text-base-content/50">
                      {r.pickup.areaName}, {r.pickup.city}
                    </p>
                  </td>
                  <td className="whitespace-nowrap text-sm">
                    {date(r.pickup.preferredDate)}
                    <p className="text-xs text-base-content/50">{r.pickup.preferredTimeSlot}</p>
                  </td>
                  <td className="max-w-40 truncate text-sm">{r.items.map((i) => i.categoryName).join(', ')}</td>
                  <td className="whitespace-nowrap text-right text-sm">{kg(r.items.reduce((s, i) => s + i.estimatedWeight, 0))}</td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td>
                    <Link href={`/operator/requests/${r._id}`} className="btn btn-primary btn-sm">
                      <FiEye /> Manage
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
