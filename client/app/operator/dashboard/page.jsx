'use client';
import Link from 'next/link';
import { FiInbox, FiCalendar, FiTruck, FiCheckCircle, FiPackage, FiList } from 'react-icons/fi';
import { RiRecycleLine } from 'react-icons/ri';
import { useApi } from '@/hooks/useApi';
import { PageHeader, StatCard, ErrorState, EmptyState } from '@/components/ui/Common';
import { CardsSkeleton, BlockSkeleton } from '@/components/ui/Skeletons';
import { StatusBadge } from '@/components/ui/Badges';
import { ChartCard, MonthlyBar, Donut, StatusDonut } from '@/components/dashboard/Charts';
import { kg, date } from '@/lib/format';

export default function OperatorOverview() {
  const { data, loading, error, reload } = useApi('/api/operator/stats');
  return (
    <>
      <PageHeader
        title="Operator overview"
        subtitle="Your assigned collections at a glance."
        actions={
          <Link href="/operator/requests" className="btn btn-primary">
            <FiList /> Assigned requests
          </Link>
        }
      />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <CardsSkeleton count={6} />
      ) : (
        data && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Total assigned requests" value={data.totalAssigned} icon={FiInbox} />
            <StatCard label="New assigned (to schedule)" value={data.newAssigned} icon={FiInbox} tone="info" />
            <StatCard label="Scheduled pickups" value={data.scheduled} icon={FiCalendar} tone="secondary" />
            <StatCard label="Collected requests" value={data.collected} icon={FiTruck} tone="accent" hint={`${data.awaitingRecycling} awaiting recycling`} />
            <StatCard label="Completed requests" value={data.completed} icon={FiCheckCircle} tone="success" />
            <StatCard label="Total collected weight" value={kg(data.totalWeight)} icon={FiPackage} tone="primary" />
          </div>
        )
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard title="Collection statistics" subtitle="Kilograms collected per month">
          {loading ? <BlockSkeleton className="h-full" /> : <MonthlyBar data={data?.monthly} dataKey="weight" name="Collected (kg)" format={kg} />}
        </ChartCard>
        <ChartCard title="Waste category distribution" subtitle="Collected weight by category">
          {loading ? <BlockSkeleton className="h-full" /> : <Donut data={data?.categoryDistribution} valueKey="weight" format={kg} />}
        </ChartCard>
        <ChartCard title="Requests by status">{loading ? <BlockSkeleton className="h-full" /> : <StatusDonut data={data?.statusDistribution} />}</ChartCard>
        <div className="card-soft p-5">
          <h3 className="font-semibold text-neutral">Upcoming pickups</h3>
          {loading ? (
            <BlockSkeleton className="mt-4 h-60" />
          ) : !data?.upcoming?.length ? (
            <div className="mt-4">
              <EmptyState title="No upcoming pickups" />
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-base-200">
              {data.upcoming.map((r) => (
                <li key={r._id}>
                  <Link href={`/operator/requests/${r._id}`} className="flex items-center justify-between gap-3 py-3 hover:text-primary">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold">{r.requestNumber}</p>
                      <p className="truncate text-xs text-base-content/60">
                        {r.customerInfo?.name} · {r.pickup.areaName}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={r.status} />
                      <p className="mt-1 text-xs text-base-content/60">{date(r.schedule?.date || r.pickup.preferredDate)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data?.awaitingRecycling > 0 && (
            <Link href="/operator/recycling" className="btn btn-outline btn-primary btn-sm mt-4 w-full">
              <RiRecycleLine /> {data.awaitingRecycling} paid request(s) to process
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
