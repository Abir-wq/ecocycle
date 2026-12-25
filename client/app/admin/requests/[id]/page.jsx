'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck, FiX, FiTrash2, FiUserCheck, FiSlash } from 'react-icons/fi';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { money, dateTime, PAYMENT_META } from '@/lib/format';
import { ErrorState, ConfirmDialog } from '@/components/ui/Common';
import { BlockSkeleton } from '@/components/ui/Skeletons';
import RequestDetails, { RequestHeader } from '@/components/dashboard/RequestDetails';

const PRE = ['REQUESTED', 'APPROVED', 'SCHEDULED'];

export default function AdminRequestDetail({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: r, loading, error, reload } = useApi(`/api/admin/requests/${id}`);
  const [operators, setOperators] = useState([]);
  const [opId, setOpId] = useState('');
  const [dialog, setDialog] = useState(null); // 'reject' | 'cancel' | 'delete'
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/api/admin/operators?all=1&status=active&sort=name')
      .then((res) => setOperators(res.data))
      .catch(() => {});
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch / sync from external data
    if (r?.operator) setOpId(String(r.operator));
  }, [r?.operator]);

  async function act(path, body, msg) {
    setBusy(true);
    try {
      const res = await api(`/api/admin/requests/${id}/${path}`, { method: 'PATCH', body });
      toast.success(msg || res.message);
      setDialog(null);
      setReason('');
      reload(true);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/admin/requests/${id}`, { method: 'DELETE' });
      toast.success('Request deleted');
      router.replace('/admin/requests');
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  }

  if (loading) return <BlockSkeleton className="h-[70vh]" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const canAssign = ['APPROVED', 'SCHEDULED'].includes(r.status);
  const canDelete = ['REJECTED', 'CANCELLED'].includes(r.status) && !r.payments?.length;

  const panel = (
    <>
      {(r.status === 'REQUESTED' || canAssign) && (
        <div className="card-soft border-2 border-primary/30 p-5">
          <h3 className="flex items-center gap-2 font-semibold text-neutral">
            <FiUserCheck className="text-primary" /> {r.status === 'REQUESTED' ? 'Approve & assign operator' : 'Reassign operator'}
          </h3>
          <p className="mt-1 text-xs text-base-content/60">
            {r.status === 'REQUESTED' ? 'Choose an active operator to approve this request.' : 'Allowed until collection starts. The new operator must confirm the schedule again.'}
          </p>
          <select className="select select-bordered mt-3 w-full" value={opId} onChange={(e) => setOpId(e.target.value)} aria-label="Operator">
            <option value="">Select active operator</option>
            {operators.map((o) => (
              <option key={o._id} value={o._id}>
                {o.name} · {o.stats.active} active job(s)
              </option>
            ))}
          </select>
          {r.status === 'REQUESTED' ? (
            <button className="btn btn-primary mt-3 w-full" disabled={!opId || busy} onClick={() => act('approve', { operatorId: opId })}>
              {busy ? <span className="loading loading-spinner loading-sm" /> : <FiCheck />} Approve request
            </button>
          ) : (
            <button className="btn btn-outline btn-primary mt-3 w-full" disabled={!opId || opId === String(r.operator) || busy} onClick={() => act('assign', { operatorId: opId })}>
              Reassign
            </button>
          )}
        </div>
      )}
      {PRE.includes(r.status) && (
        <div className="card-soft p-5">
          <h3 className="font-semibold text-neutral">Other actions</h3>
          <div className="mt-3 grid gap-2">
            <button className="btn btn-outline btn-error" onClick={() => setDialog('reject')}>
              <FiX /> Reject request
            </button>
            <button className="btn btn-ghost" onClick={() => setDialog('cancel')}>
              <FiSlash /> Cancel request
            </button>
          </div>
        </div>
      )}
      {r.payments?.length > 0 && (
        <div className="card-soft p-5">
          <h3 className="font-semibold text-neutral">Payment records</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {r.payments.map((p) => (
              <li key={p._id} className="rounded-lg bg-base-200 p-3">
                <div className="flex justify-between">
                  <span className="font-medium">{money(p.amount)}</span>
                  <span className={`badge badge-sm ${PAYMENT_META[p.status]?.cls}`}>{PAYMENT_META[p.status]?.label}</span>
                </div>
                <p className="mt-1 break-all font-mono text-[11px] text-base-content/50">{p.transactionId || p.sessionId}</p>
                <p className="text-[11px] text-base-content/50">{dateTime(p.paidAt || p.createdAt)} {p.verifiedVia && `· ${p.verifiedVia}`}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );

  return (
    <>
      <RequestHeader
        r={r}
        actions={
          <>
            <Link href="/admin/requests" className="btn btn-ghost">
              <FiArrowLeft /> Back
            </Link>
            {canDelete && (
              <button className="btn btn-outline btn-error" onClick={() => setDialog('delete')}>
                <FiTrash2 /> Delete
              </button>
            )}
          </>
        }
      />
      <RequestDetails r={r} aside={<div className="space-y-4">{panel}</div>} />

      <ConfirmDialog
        open={dialog === 'reject' || dialog === 'cancel'}
        onClose={() => setDialog(null)}
        loading={busy}
        title={dialog === 'reject' ? 'Reject this request?' : 'Cancel this request?'}
        confirmText={dialog === 'reject' ? 'Reject request' : 'Cancel request'}
        message={dialog === 'reject' ? 'The customer will be notified with your reason.' : 'The customer and operator will be notified.'}
        onConfirm={() => {
          if (dialog === 'reject' && reason.trim().length < 5) return toast.error('Enter a rejection reason (at least 5 characters)');
          act(dialog, { reason });
        }}
      >
        <textarea
          className="textarea textarea-bordered mt-4 w-full"
          rows={3}
          maxLength={500}
          placeholder={dialog === 'reject' ? 'Rejection reason (required)' : 'Reason (optional)'}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </ConfirmDialog>
      <ConfirmDialog
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        onConfirm={remove}
        loading={busy}
        title="Delete request permanently?"
        confirmText="Delete"
        message={`${r.requestNumber} will be permanently removed. Requests with collection or payment records cannot be deleted.`}
      />
    </>
  );
}
