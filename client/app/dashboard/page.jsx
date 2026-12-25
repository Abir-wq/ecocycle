'use client';
import Link from 'next/link';
import { FiList, FiClock, FiCalendar, FiCheckCircle, FiPackage, FiDollarSign, FiPlusCircle, FiArrowRight } from 'react-icons/fi';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/lib/auth-client';
import { PageHeader, StatCard, ErrorState, EmptyState } from '@/components/ui/Common';
import { CardsSkeleton, BlockSkeleton } from '@/components/ui/Skeletons';
import { StatusBadge, PaymentBadge } from '@/components/ui/Badges';
import { ChartCard, StatusDonut } from '@/components/dashboard/Charts';
import { money, kg, date } from '@/lib/format';

export default function CustomerOverview() {
  const { data: session } = useSession();
  const { data, loading, error, reload } = useApi('/api/customer/stats');

  return (
    <>
      <PageHeader
        title={`Hello, ${session?.user?.name?.split(' ')[0] || 'there'} 👋`}
        subtitle="Here's a summary of your waste collection activity."
        actions={<Link href="/dashboard/request-pickup" className="btn btn-primary"><FiPlusCircle /> Request pickup</Link>}
      />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <CardsSkeleton count={6} />
      ) : data && (
        <>
          {data.awaitingPayment > 0 && (
            <div role="alert" className="alert alert-warning alert-soft mb-6">
              <FiDollarSign />
              <span>You have {data.awaitingPayment} request(s) awaiting payment.</span>
              <Link href="/dashboard/requests?status=AWAITING_PAYMENT" className="btn btn-sm">Pay now</Link>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Total requests" value={data.totalRequests} icon={FiList} />
            <StatCard label="Pending requests" value={data.pendingRequests} icon={FiClock} tone="info" hint="Requested or approved" />
            <StatCard label="Scheduled pickups" value={data.scheduledPickups} icon={FiCalendar} tone="secondary" />
            <StatCard label="Completed collections" value={data.completedCollections} icon={FiCheckCircle} tone="success" />
            <StatCard label="Total waste collected" value={kg(data.totalWasteCollected)} icon={FiPackage} tone="accent" hint={`${kg(data.totalRecycled)} recycled`} />
            <StatCard label="Total amount paid" value={money(data.totalAmountPaid)} icon={FiDollarSign} tone="primary" />
          </div>
        </>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="card-soft p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-neutral">Recent requests</h3>
            <Link href="/dashboard/requests" className="btn btn-ghost btn-sm text-primary">View all <FiArrowRight /></Link>
          </div>
          {loading ? (
            <BlockSkeleton className="h-48" />
          ) : !data?.recent?.length ? (
            <EmptyState title="No requests yet" message="Book your first waste pickup to get started." action={<Link href="/dashboard/request-pickup" className="btn btn-primary btn-sm">Request pickup</Link>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Request</th><th>Categories</th><th>Status</th><th>Payment</th><th className="text-right">Fee</th></tr></thead>
                <tbody>
                  {data.recent.map((r) => (
                    <tr key={r._id} className="hover">
                      <td>
                        <Link href={`/dashboard/requests/${r._id}`} className="font-mono text-sm font-semibold text-primary">{r.requestNumber}</Link>
                        <p className="text-xs text-base-content/50">{date(r.createdAt)}</p>
                      </td>
                      <td className="max-w-48 truncate text-sm">{r.items.map((i) => i.categoryName).join(', ')}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td><PaymentBadge status={r.paymentStatus} /></td>
                      <td className="text-right text-sm font-medium">{money(r.finalFee ?? r.estimatedFee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <ChartCard title="Request status overview" subtitle="All of your requests by status">
          {loading ? <BlockSkeleton className="h-full" /> : <StatusDonut data={data?.statusDistribution} />}
        </ChartCard>
      </div>
    </>
  );
}
