'use client';
import Link from 'next/link';
import { FiUsers, FiUserCheck, FiList, FiClock, FiCalendar, FiCheckCircle, FiPackage, FiDollarSign } from 'react-icons/fi';
import { RiRecycleLine } from 'react-icons/ri';
import { useApi } from '@/hooks/useApi';
import { PageHeader, StatCard, ErrorState } from '@/components/ui/Common';
import { CardsSkeleton, BlockSkeleton } from '@/components/ui/Skeletons';
import { ChartCard, MonthlyBar, MonthlyArea, Donut, StatusDonut, HorizontalBars } from '@/components/dashboard/Charts';
import { money, kg } from '@/lib/format';

export default function AdminOverview() {
  const { data, loading, error, reload } = useApi('/api/admin/stats');
  const t = data?.totals;

  return (
    <>
      <PageHeader
        title="Admin dashboard"
        subtitle="Platform-wide statistics, generated live from collection, payment and recycling records."
        actions={
          <Link href="/admin/requests?status=REQUESTED" className="btn btn-primary">
            <FiClock /> Review pending ({t?.pending ?? '…'})
          </Link>
        }
      />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading ? (
        <CardsSkeleton count={8} />
      ) : (
        t && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
            <StatCard label="Total customers" value={t.customers} icon={FiUsers} tone="info" />
            <StatCard label="Total operators" value={t.operators} icon={FiUserCheck} tone="secondary" />
            <StatCard label="Collection requests" value={t.requests} icon={FiList} tone="neutral" />
            <StatCard label="Pending requests" value={t.pending} icon={FiClock} tone="warning" />
            <StatCard label="Scheduled pickups" value={t.scheduled} icon={FiCalendar} tone="secondary" />
            <StatCard label="Completed requests" value={t.completed} icon={FiCheckCircle} tone="success" />
            <StatCard label="Total waste collected" value={kg(t.wasteCollected)} icon={FiPackage} tone="accent" />
            <StatCard label="Total recycled waste" value={kg(t.recycled)} icon={RiRecycleLine} tone="success" />
            <StatCard label="Total revenue" value={money(t.revenue)} icon={FiDollarSign} tone="primary" hint={`${t.payments} verified payments`} />
            <StatCard label="Awaiting payment" value={t.awaitingPayment} icon={FiDollarSign} tone="error" />
          </div>
        )
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard title="Monthly collection requests" subtitle="Requests created per month (last 12 months)">
          {loading ? <BlockSkeleton className="h-full" /> : <MonthlyBar data={data?.monthly} dataKey="requests" name="Requests" />}
        </ChartCard>
        <ChartCard title="Monthly revenue" subtitle="Verified payments per month">
          {loading ? <BlockSkeleton className="h-full" /> : <MonthlyArea data={data?.monthly} dataKey="revenue" name="Revenue" format={money} />}
        </ChartCard>
        <ChartCard title="Waste category distribution" subtitle="Collected kg by category">
          {loading ? <BlockSkeleton className="h-full" /> : <Donut data={data?.categoryDistribution} valueKey="collected" format={kg} />}
        </ChartCard>
        <ChartCard title="Recycled vs non-recycled waste" subtitle="Processed waste only">
          {loading ? <BlockSkeleton className="h-full" /> : <Donut data={data?.recycling} colors={['#16a34a', '#94a3b8']} format={kg} />}
        </ChartCard>
        <ChartCard title="Request status distribution">{loading ? <BlockSkeleton className="h-full" /> : <StatusDonut data={data?.statusDistribution} />}</ChartCard>
        <ChartCard title="Monthly waste collection" subtitle="Kg collected per month">
          {loading ? <BlockSkeleton className="h-full" /> : <MonthlyBar data={data?.monthly} dataKey="waste" name="Collected" color="#f2a93b" format={kg} />}
        </ChartCard>
        <ChartCard title="Recyclable vs non-recyclable by category" className="lg:col-span-2">
          {loading ? (
            <BlockSkeleton className="h-full" />
          ) : (
            <HorizontalBars
              data={data?.categoryDistribution}
              format={kg}
              bars={[
                { key: 'recyclable', name: 'Recyclable', color: '#16a34a', stack: 'a' },
                { key: 'nonRecyclable', name: 'Non-recyclable', color: '#94a3b8', stack: 'a' },
              ]}
            />
          )}
        </ChartCard>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="card-soft p-5">
          <h3 className="font-semibold text-neutral">Area-wise collection statistics</h3>
          {loading ? (
            <BlockSkeleton className="mt-4 h-48" />
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Area</th>
                    <th className="text-right">Requests</th>
                    <th className="text-right">Completed</th>
                    <th className="text-right">Collected</th>
                    <th className="text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.areas || []).map((a) => (
                    <tr key={`${a.area}-${a.city}`}>
                      <td>
                        <p className="font-medium">{a.area}</p>
                        <p className="text-xs text-base-content/50">{a.city}</p>
                      </td>
                      <td className="text-right">{a.requests}</td>
                      <td className="text-right">{a.completed}</td>
                      <td className="text-right">{kg(a.collected)}</td>
                      <td className="text-right">{money(a.revenue)}</td>
                    </tr>
                  ))}
                  {!data?.areas?.length && (
                    <tr>
                      <td colSpan={5} className="text-center text-base-content/50">
                        No data yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card-soft p-5">
          <h3 className="font-semibold text-neutral">Recycling center performance</h3>
          {loading ? (
            <BlockSkeleton className="mt-4 h-48" />
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Center</th>
                    <th className="text-right">Batches</th>
                    <th className="text-right">Processed</th>
                    <th className="text-right">Recycled</th>
                    <th>Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.centers || []).map((c) => (
                    <tr key={c.name}>
                      <td className="font-medium">{c.name}</td>
                      <td className="text-right">{c.batches}</td>
                      <td className="text-right">{kg(c.processed)}</td>
                      <td className="text-right">{kg(c.recyclable)}</td>
                      <td className="min-w-28">
                        <div className="flex items-center gap-2">
                          <progress className="progress progress-success w-16" value={c.rate} max={100} />
                          <span className="text-xs">{Math.round(c.rate)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!data?.centers?.length && (
                    <tr>
                      <td colSpan={5} className="text-center text-base-content/50">
                        No recycling records yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
