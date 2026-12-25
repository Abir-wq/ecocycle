'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FiCheckCircle, FiXCircle, FiAlertCircle } from 'react-icons/fi';
import { api } from '@/lib/api';
import { money } from '@/lib/format';

export default function PaymentResult() {
  const params = useSearchParams();
  const sessionId = params.get('session_id');
  const cancelled = params.get('cancelled') === '1';
  const [state, setState] = useState({ loading: true });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch / sync from external data
    if (!sessionId) return setState({ loading: false, error: 'Missing payment session.' });
    // The URL alone proves nothing: the server verifies the session with Stripe.
    api(cancelled ? '/api/payments/cancel' : '/api/payments/verify', { method: 'POST', body: { sessionId } })
      .then((r) => setState({ loading: false, ...r.data }))
      .catch((e) => setState({ loading: false, error: e.message }));
  }, [sessionId, cancelled]);

  if (state.loading)
    return (
      <div className="card-soft mx-auto max-w-lg p-10 text-center">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="mt-4 font-semibold text-neutral">Verifying your payment with the gateway…</p>
        <p className="mt-1 text-sm text-base-content/60">Please don&apos;t close this page.</p>
      </div>
    );

  const reqLink = state.requestId ? `/dashboard/requests/${state.requestId}` : '/dashboard/requests';
  let icon, title, text, tone;
  if (state.error) {
    icon = <FiAlertCircle />; tone = 'text-error bg-error/10';
    title = 'We could not verify this payment'; text = state.error;
  } else if (state.paid) {
    icon = <FiCheckCircle />; tone = 'text-success bg-success/10';
    title = 'Payment successful'; text = `Your payment of ${money(state.amount)} for ${state.requestNumber || 'your request'} was verified.`;
  } else if (state.status === 'CANCELLED' || cancelled) {
    icon = <FiXCircle />; tone = 'text-base-content/70 bg-base-200';
    title = 'Payment cancelled'; text = 'No money was taken. You can retry the payment from your request whenever you are ready.';
  } else if (state.status === 'PENDING' && state.sessionStatus === 'complete') {
    icon = <FiAlertCircle />; tone = 'text-warning bg-warning/10';
    title = 'Payment processing'; text = 'Your bank is still confirming this payment. We will notify you once it is verified.';
  } else {
    icon = <FiXCircle />; tone = 'text-error bg-error/10';
    title = 'Payment not completed'; text = 'The payment failed or was not finished. Your request is still unpaid and you can try again.';
  }

  return (
    <div className="card-soft mx-auto max-w-lg p-10 text-center">
      <div className={`mx-auto grid h-16 w-16 place-items-center rounded-full text-3xl ${tone}`}>{icon}</div>
      <h1 className="mt-5 text-2xl font-bold text-neutral">{title}</h1>
      <p className="mt-2 text-base-content/70">{text}</p>
      {state.transactionId && <p className="mt-3 break-all font-mono text-xs text-base-content/50">Transaction: {state.transactionId}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href={reqLink} className="btn btn-primary">{state.paid ? 'View request' : 'Back to request'}</Link>
        <Link href="/dashboard/payments" className="btn btn-ghost">Payment history</Link>
      </div>
    </div>
  );
}
