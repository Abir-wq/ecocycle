'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RiRecycleLine } from 'react-icons/ri';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { PageHeader, ErrorState, EmptyState, Pagination } from '@/components/ui/Common';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { StatusBadge } from '@/components/ui/Badges';
import RecyclingPanel from '@/components/dashboard/RecyclingPanel';
import { kg, date } from '@/lib/format';

export default function RecyclingPage() {
  const [tab, setTab] = useState('PAID');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [centers, setCenters] = useState([]);
  const { data, meta, loading, error, reload, setData } = useApi(`/api/operator/requests?status=${tab}&page=${page}&limit=10&sort=-createdAt`);

  useEffect(() => {
    api('/api/operator/centers')
      .then((r) => setCenters(r.data))
      .catch(() => {});
  }, []);

  function onChange(updated) {
    setData((list) =>
      updated.status === 'COMPLETED' && tab === 'PAID' ? list.filter((x) => x._id !== updated._id) : list.map((x) => (x._id === updated._id ? updated : x))
    );
    setSelected(updated.status === 'COMPLETED' ? null : updated);
  }

  return (
    <>
      <PageHeader title="Waste sorting & recycling" subtitle="Record recyclable and non-recyclable quantities for paid collections." />
      <div role="tablist" className="tabs tabs-box mb-4 w-fit">
        {[
          ['PAID', 'To process'],
          ['COMPLETED', 'Completed'],
        ].map(([s, l]) => (
          <button
            key={s}
            role="tab"
            className={`tab ${tab === s ? 'tab-active' : ''}`}
            onClick={() => {
              setTab(s);
              setPage(1);
              setSelected(null);
            }}
          >
            {l}
          </button>
        ))}
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      <div className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <div>
          {loading ? (
            <TableSkeleton rows={5} cols={3} />
          ) : !data?.length ? (
            <EmptyState
              title={tab === 'PAID' ? 'Nothing to process' : 'No completed requests'}
              message={tab === 'PAID' ? 'Paid collections waiting for sorting will appear here.' : undefined}
            />
          ) : (
            <ul className="space-y-3">
              {data.map((r) => {
                const done = r.items.filter((i) => i.processingStatus === 'PROCESSED').length;
                const total = r.items.reduce((s, i) => s + (i.actualWeight || 0), 0);
                return (
                  <li key={r._id}>
                    <button onClick={() => setSelected(r)} className={`card-soft w-full p-4 text-left transition hover:shadow-md ${selected?._id === r._id ? 'ring-2 ring-primary' : ''}`}>
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono font-semibold">{r.requestNumber}</p>
                          <p className="text-xs text-base-content/60">
                            {r.customerInfo?.name} · collected {date(r.collectionDetails?.collectedAt)}
                          </p>
                        </div>
                        <StatusBadge status={r.status} />
                      </div>
                      <div className="mt-3 flex items-center gap-3 text-xs text-base-content/60">
                        <span>{kg(total)}</span>
                        <progress className="progress progress-primary flex-1" value={done} max={r.items.length} />
                        <span>
                          {done}/{r.items.length}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination meta={meta} onPage={setPage} />
        </div>
        <div className="card-soft h-fit p-5">
          {selected ? (
            selected.status === 'PAID' ? (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <p className="font-mono font-semibold">{selected.requestNumber}</p>
                  <Link href={`/operator/requests/${selected._id}`} className="btn btn-ghost btn-xs">
                    Full details
                  </Link>
                </div>
                <RecyclingPanel request={selected} centers={centers} onChange={onChange} />
              </>
            ) : (
              <div className="space-y-2">
                <p className="mb-3 font-mono font-semibold">{selected.requestNumber}</p>
                {selected.items.map((i) => (
                  <div key={i._id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-base-200 p-3 text-sm">
                    <span className="font-medium">{i.categoryName}</span>
                    <span>
                      {kg(i.recyclableWeight)} recycled of {kg(i.actualWeight)} · {i.recyclingCenterName || '—'}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="flex flex-col items-center py-16 text-center text-base-content/50">
              <RiRecycleLine className="text-4xl" />
              <p className="mt-2 text-sm">Select a request to record sorting results.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
