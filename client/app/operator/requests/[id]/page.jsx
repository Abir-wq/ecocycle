'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCalendar, FiTruck, FiDollarSign } from 'react-icons/fi';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { money, kg, TIME_SLOTS, todayISO } from '@/lib/format';
import { ErrorState, ConfirmDialog } from '@/components/ui/Common';
import { BlockSkeleton } from '@/components/ui/Skeletons';
import ImageUpload from '@/components/ui/ImageUpload';
import RequestDetails, { RequestHeader } from '@/components/dashboard/RequestDetails';
import RecyclingPanel from '@/components/dashboard/RecyclingPanel';

const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

/** Step 2: confirm (or change) the pickup schedule. */
function SchedulePanel({ r, onDone }) {
  const preferred = iso(r.pickup.preferredDate);
  const [d, setD] = useState(iso(r.schedule?.date) || (preferred >= todayISO() ? preferred : todayISO()));
  const [slot, setSlot] = useState(r.schedule?.timeSlot || r.pickup.preferredTimeSlot);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!d || d < todayISO()) return toast.error('Choose a valid date (today or later)');
    if (!slot) return toast.error('Choose a time slot');
    setBusy(true);
    try {
      const res = await api(`/api/operator/requests/${r._id}/schedule`, { method: 'PATCH', body: { date: d, timeSlot: slot } });
      toast.success(res.message);
      onDone(res.data);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card-soft border-2 border-secondary/40 p-5">
      <h3 className="flex items-center gap-2 font-semibold text-neutral">
        <FiCalendar className="text-secondary" /> {r.status === 'SCHEDULED' ? 'Reschedule pickup' : 'Confirm pickup schedule'}
      </h3>
      <div className="mt-4 space-y-3">
        <div>
          <label className="label-text-sm" htmlFor="sdate">Confirmed pickup date</label>
          <input id="sdate" type="date" min={todayISO()} className="input input-bordered w-full" value={d} onChange={(e) => setD(e.target.value)} />
        </div>
        <div>
          <label className="label-text-sm" htmlFor="sslot">Time slot</label>
          <select id="sslot" className="select select-bordered w-full" value={slot} onChange={(e) => setSlot(e.target.value)}>
            {TIME_SLOTS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary w-full" onClick={save} disabled={busy}>
          {busy && <span className="loading loading-spinner loading-sm" />} Save schedule
        </button>
      </div>
    </div>
  );
}

/** Step 3: record actual weights per category. */
function CollectPanel({ r, onDone }) {
  const [weights, setWeights] = useState(() => Object.fromEntries(r.items.map((i) => [i._id, i.actualWeight ?? ''])));
  const [proof, setProof] = useState(r.collectionDetails?.proofImage || '');
  const [notes, setNotes] = useState(r.collectionDetails?.notes || '');
  const [collectedAt, setCollectedAt] = useState(iso(r.collectionDetails?.collectedAt) || todayISO());
  const [busy, setBusy] = useState(false);
  const preview = r.items.reduce((s, i) => s + (Number(weights[i._id]) || 0) * i.unitPrice, 0);

  async function save() {
    for (const i of r.items) {
      const w = weights[i._id];
      if (w === '' || Number(w) < 0 || Number.isNaN(Number(w))) return toast.error(`Enter a valid actual weight for ${i.categoryName}`);
    }
    if (r.items.every((i) => Number(weights[i._id]) === 0)) return toast.error('Total weight must be more than 0 kg');
    if (collectedAt > todayISO()) return toast.error('Collection date cannot be in the future');
    setBusy(true);
    try {
      const res = await api(`/api/operator/requests/${r._id}/collect`, {
        method: 'PATCH',
        body: { items: r.items.map((i) => ({ itemId: i._id, actualWeight: Number(weights[i._id]) })), proofImage: proof, notes, collectedAt },
      });
      toast.success(res.message);
      onDone(res.data);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card-soft border-2 border-accent/50 p-5">
      <h3 className="flex items-center gap-2 font-semibold text-neutral">
        <FiTruck className="text-amber-600" /> {r.status === 'COLLECTED' ? 'Edit collected weights' : 'Record waste collection'}
      </h3>
      <div className="mt-4 space-y-3">
        {r.items.map((i) => (
          <div key={i._id}>
            <label className="label-text-sm" htmlFor={`aw-${i._id}`}>
              {i.categoryName} <span className="text-xs text-base-content/50">(est. {kg(i.estimatedWeight)})</span>
            </label>
            <label className="input input-bordered flex w-full items-center gap-2">
              <input id={`aw-${i._id}`} type="number" min="0" step="0.01" className="grow" value={weights[i._id]} onChange={(e) => setWeights({ ...weights, [i._id]: e.target.value })} />
              <span className="text-xs text-base-content/50">kg</span>
            </label>
          </div>
        ))}
        <div>
          <label className="label-text-sm" htmlFor="cdate">Collection date</label>
          <input id="cdate" type="date" max={todayISO()} className="input input-bordered w-full" value={collectedAt} onChange={(e) => setCollectedAt(e.target.value)} />
        </div>
        <div>
          <span className="label-text-sm">Collection proof (optional)</span>
          <ImageUpload folder="proofs" value={proof} onChange={setProof} label="Upload proof photo" />
        </div>
        <div>
          <label className="label-text-sm" htmlFor="cnotes">Collection notes (optional)</label>
          <textarea id="cnotes" rows={2} maxLength={1000} className="textarea textarea-bordered w-full" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <p className="rounded-lg bg-base-200 p-2 text-xs text-base-content/70">
          Fee preview: <b>{money(preview)}</b> (the server calculates the final fee from the saved unit prices)
        </p>
        <button className="btn btn-accent w-full" onClick={save} disabled={busy}>
          {busy && <span className="loading loading-spinner loading-sm" />} Save collection
        </button>
      </div>
    </div>
  );
}

/** Step D: confirm the server-calculated final fee → AWAITING_PAYMENT. */
function FeePanel({ r, onDone }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    try {
      const res = await api(`/api/operator/requests/${r._id}/confirm-fee`, { method: 'PATCH' });
      toast.success(res.message);
      setConfirm(false);
      onDone(res.data);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="card-soft border-2 border-warning p-5">
      <h3 className="flex items-center gap-2 font-semibold text-neutral">
        <FiDollarSign className="text-warning" /> Final fee
      </h3>
      <ul className="mt-3 space-y-1 text-sm">
        {r.items.map((i) => (
          <li key={i._id} className="flex justify-between gap-2">
            <span>
              {i.categoryName}: {kg(i.actualWeight)} × {money(i.unitPrice)}
            </span>
            <span>{money(i.actualWeight * i.unitPrice)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between border-t border-base-200 pt-3 font-semibold">
        <span>Total</span>
        <span className="text-primary">{money(r.finalFee)}</span>
      </p>
      <p className="mt-2 text-xs text-base-content/50">Calculated on the server. Unit prices are locked from the time of the request.</p>
      <button className="btn btn-warning mt-4 w-full" onClick={() => setConfirm(true)}>
        Confirm final amount
      </button>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={go}
        loading={busy}
        danger={false}
        title="Confirm final fee?"
        confirmText="Confirm & request payment"
        message={`The customer will be asked to pay ${money(r.finalFee)}. Weights can no longer be edited after this.`}
      />
    </div>
  );
}

export default function OperatorRequestDetail({ params }) {
  const { id } = use(params);
  const { data, loading, error, reload, setData } = useApi(`/api/operator/requests/${id}`);
  const [centers, setCenters] = useState([]);

  useEffect(() => {
    if (data?.status === 'PAID') api('/api/operator/centers').then((r) => setCenters(r.data)).catch(() => {});
  }, [data?.status]);

  if (loading) return <BlockSkeleton className="h-[70vh]" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const r = data;

  let panel = null;
  if (r.status === 'APPROVED') panel = <SchedulePanel r={r} onDone={setData} />;
  if (r.status === 'SCHEDULED')
    panel = (
      <>
        <CollectPanel r={r} onDone={setData} />
        <SchedulePanel r={r} onDone={setData} />
      </>
    );
  if (r.status === 'COLLECTED')
    panel = (
      <>
        <FeePanel r={r} onDone={setData} />
        <CollectPanel r={r} onDone={setData} />
      </>
    );
  if (r.status === 'AWAITING_PAYMENT')
    panel = (
      <div role="status" className="alert alert-warning alert-soft">
        <span>Waiting for the customer to pay {money(r.finalFee)}. Recycling can be recorded once the payment is verified.</span>
      </div>
    );

  return (
    <>
      <RequestHeader
        r={r}
        actions={
          <Link href="/operator/requests" className="btn btn-ghost">
            <FiArrowLeft /> Back
          </Link>
        }
      />
      {r.status === 'PAID' && (
        <div id="recycling" className="card-soft mb-6 p-5">
          <RecyclingPanel request={r} centers={centers} onChange={setData} />
        </div>
      )}
      <RequestDetails r={r} showOperator={false} aside={panel && <div className="space-y-4">{panel}</div>} />
    </>
  );
}
