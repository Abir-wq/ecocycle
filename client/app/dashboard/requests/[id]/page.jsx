'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCreditCard, FiXCircle } from 'react-icons/fi';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { money, dateTime, PAYMENT_META } from '@/lib/format';
import { ErrorState, ConfirmDialog } from '@/components/ui/Common';
import { BlockSkeleton } from '@/components/ui/Skeletons';
import RequestDetails, { RequestHeader } from '@/components/dashboard/RequestDetails';

const CANCELLABLE = ['REQUESTED', 'APPROVED', 'SCHEDULED'];

export default function CustomerRequestDetail({ params }) {
  const { id } = use(params);
  const { data: r, loading, error, reload } = useApi(`/api/customer/requests/${id}`);
  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);

  async function cancel() {
    setBusy(true);
    try {
      await api(`/api/customer/requests/${id}/cancel`, { method: 'PATCH', body: { reason } });
      toast.success('Request cancelled');
      setConfirm(false);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    setPaying(true);
    try {
      const res = await api('/api/payments/checkout', { method: 'POST', body: { requestId: id } });
      window.location.href = res.url; // redirect to Stripe Checkout
    } catch (e) {
      toast.error(e.message);
      setPaying(false);
      reload();
    }
  }

  if (loading) return <BlockSkeleton className="h-[70vh]" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const canPay = r.status === 'AWAITING_PAYMENT' && r.paymentStatus !== 'PAID';
  const actions = (
    <>
      <Link href="/dashboard/requests" className="btn btn-ghost"><FiArrowLeft /> Back</Link>
      {CANCELLABLE.includes(r.status) && <button className="btn btn-outline btn-error" onClick={() => setConfirm(true)}><FiXCircle /> Cancel request</button>}
    </>
  );

  const paymentPanel = (canPay || r.payments?.length > 0) && (
    <div className={`card-soft p-5 ${canPay ? 'border-2 border-warning' : ''}`}>
      <h3 className="font-semibold text-neutral">Payment</h3>
      {canPay && (
        <>
          <p className="mt-1 text-sm text-base-content/60">Final collection fee, calculated from the actual weight collected:</p>
          <p className="mt-2 font-display text-3xl font-bold text-primary">{money(r.finalFee)}</p>
          {r.paymentStatus === 'FAILED' && <p className="mt-2 text-sm text-error">Your last payment attempt failed or was cancelled. You can try again.</p>}
          <button className="btn btn-primary mt-4 w-full" onClick={pay} disabled={paying}>
            {paying ? <span className="loading loading-spinner loading-sm" /> : <FiCreditCard />} {paying ? 'Redirecting to secure checkout…' : r.paymentStatus === 'FAILED' ? 'Retry payment' : 'Pay now'}
          </button>
          <p className="mt-2 text-center text-xs text-base-content/50">Secure card payment by Stripe</p>
        </>
      )}
      {r.payments?.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm">
          {r.payments.map((p) => (
            <li key={p._id} className="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2">
              <span>{money(p.amount)} · <span className="text-xs text-base-content/50">{dateTime(p.paidAt || p.createdAt)}</span></span>
              <span className={`badge badge-sm ${PAYMENT_META[p.status]?.cls}`}>{PAYMENT_META[p.status]?.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <>
      <RequestHeader r={r} actions={actions} />
      <RequestDetails r={r} showCustomer={false} aside={paymentPanel} />
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={cancel}
        loading={busy}
        title="Cancel this request?"
        confirmText="Yes, cancel request"
        message={`Request ${r.requestNumber} will be cancelled. This cannot be undone.`}
      >
        <textarea className="textarea textarea-bordered mt-4 w-full" rows={2} placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
      </ConfirmDialog>
    </>
  );
}
