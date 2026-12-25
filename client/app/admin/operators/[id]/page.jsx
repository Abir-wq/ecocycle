'use client';
import Link from 'next/link';
import { use } from 'react';
import { FiArrowLeft, FiInbox, FiCheckCircle, FiPackage, FiMail, FiPhone } from 'react-icons/fi';
import { RiRecycleLine } from 'react-icons/ri';
import { useApi } from '@/hooks/useApi';
import { ErrorState, StatCard, EmptyState } from '@/components/ui/Common';
import { BlockSkeleton } from '@/components/ui/Skeletons';
import { ActiveBadge, StatusBadge, PaymentBadge } from '@/components/ui/Badges';
import { ChartCard, StatusDonut } from '@/components/dashboard/Charts';
import { Avatar } from '@/components/UserMenu';
import { kg, date, money } from '@/lib/format';

export default function OperatorDetail({ params }) {
  const { id } = use(params);
  const { data: o, loading, error, reload } = useApi(`/api/admin/operators/${id}`);
  if (loading) return <BlockSkeleton className="h-[70vh]" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const completed = o.statusDistribution.find((s) => s.status === 'COMPLETED')?.count || 0;

  return (
    <>
      <Link href="/admin/operators" className="btn btn-ghost btn-sm mb-4">
        <FiArrowLeft /> All operators
      </Link>
      <div className="card-soft mb-6 flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <Avatar user={o} size="w-16" />
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-neutral">{o.name}</h1>
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-base-content/70">
            <span className="flex items-center gap-1"><FiMail /> {o.email}</span>
            <span className="flex items-center gap-1"><FiPhone /> {o.phone}</span>
            <span>Joined {date(o.createdAt)}</span>
          </div>
        </div>
        <ActiveBadge active={o.isActive} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned requests" value={o.totalAssigned} icon={FiInbox} />
        <StatCard label="Completed" value={completed} icon={FiCheckCircle} tone="success" />
        <StatCard label="Waste collected" value={kg(o.collectedKg)} icon={FiPackage} tone="accent" />
        <StatCard label="Waste recycled" value={kg(o.recycledKg)} icon={RiRecycleLine} tone="success" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_2fr]">
        <ChartCard title="Assigned requests by status">
          <StatusDonut data={o.statusDistribution} />
        </ChartCard>
        <div className="card-soft p-5">
          <h3 className="mb-4 font-semibold text-neutral">Assigned collection requests (latest 20)</h3>
          {!o.requests.length ? (
            <EmptyState title="No assignments yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr><th>Request</th><th>Customer</th><th>Area</th><th>Status</th><th>Payment</th><th className="text-right">Fee</th></tr>
                </thead>
                <tbody>
                  {o.requests.map((r) => (
                    <tr key={r._id} className="hover">
                      <td><Link href={`/admin/requests/${r._id}`} className="font-mono font-semibold text-primary">{r.requestNumber}</Link></td>
                      <td>{r.customerInfo?.name}</td>
                      <td>{r.pickup?.areaName}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td><PaymentBadge status={r.paymentStatus} /></td>
                      <td className="text-right">{money(r.finalFee ?? r.estimatedFee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
