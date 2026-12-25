'use client';
import { useState } from 'react';
import { useApi, useDebounced } from '@/hooks/useApi';
import { PageHeader, ErrorState, EmptyState, Pagination } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import AdminToolbar from '@/components/dashboard/AdminToolbar';
import { toQuery } from '@/components/dashboard/RequestFilters';
import { Avatar } from '@/components/UserMenu';
import { money, date } from '@/lib/format';

export default function AdminCustomers() {
  const [f, setF] = useState({ search: '', sort: '-createdAt', page: 1 });
  const search = useDebounced(f.search);
  const { data, meta, loading, error, reload } = useApi(`/api/admin/customers?${toQuery({ ...f, search, limit: 10 })}`);
  return (
    <>
      <PageHeader title="Customers" subtitle="Registered customer accounts (public registration only creates customers)." />
      <AdminToolbar value={f} onChange={setF} showStatus={false} placeholder="Search name, email or phone" sorts={[['-createdAt', 'Newest'], ['createdAt', 'Oldest'], ['name', 'Name A–Z']]} />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? <TableSkeleton /> : !data?.length ? <EmptyState title="No customers found" /> : (
        <div className="card-soft overflow-x-auto">
          <table className="table">
            <thead><tr><th>Customer</th><th>Phone</th><th className="text-right">Requests</th><th className="text-right">Total paid</th><th>Joined</th></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u._id} className="hover">
                  <td><div className="flex items-center gap-3"><Avatar user={u} size="w-9" /><div><p className="font-semibold text-neutral">{u.name}</p><p className="text-xs text-base-content/50">{u.email}</p></div></div></td>
                  <td className="text-sm">{u.phone || '—'}</td>
                  <td className="text-right">{u.requests}</td>
                  <td className="text-right">{money(u.spent)}</td>
                  <td className="text-sm">{date(u.createdAt)}</td>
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
