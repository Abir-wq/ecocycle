'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiCheckCircle } from 'react-icons/fi';
import { RiRecycleLine } from 'react-icons/ri';
import { api } from '@/lib/api';
import { kg } from '@/lib/format';
import { ConfirmDialog } from '@/components/ui/Common';

function ItemForm({ request, item, centers, onSaved }) {
  const [v, setV] = useState({
    recyclableWeight: item.recyclableWeight ?? '',
    nonRecyclableWeight: item.nonRecyclableWeight ?? '',
    recyclingCenter: item.recyclingCenter || '',
    notes: item.processingNotes || '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const rec = round2(v.recyclableWeight);
  const non = round2(v.nonRecyclableWeight);
  const sum = round2(rec + non);
  const matches = sum === round2(item.actualWeight);

  function setRecyclable(val) {
    // Convenience: auto-fill the remainder as non-recyclable
    const r = Number(val);
    setV((p) => ({
      ...p,
      recyclableWeight: val,
      nonRecyclableWeight: val === '' || Number.isNaN(r) ? p.nonRecyclableWeight : Math.max(0, Math.round((item.actualWeight - r) * 100) / 100),
    }));
  }

  async function save(e) {
    e.preventDefault();
    setErr('');
    if (v.recyclableWeight === '' || v.nonRecyclableWeight === '') return setErr('Enter both weights');
    if (rec < 0 || non < 0) return setErr('Weights cannot be negative');
    if (!matches) return setErr(`Recyclable + non-recyclable must equal ${item.actualWeight} kg (currently ${sum} kg)`);
    setBusy(true);
    try {
      const res = await api(`/api/operator/requests/${request._id}/items/${item._id}/recycling`, {
        method: 'PATCH',
        body: { recyclableWeight: rec, nonRecyclableWeight: non, recyclingCenter: v.recyclingCenter, notes: v.notes },
      });
      toast.success(res.message);
      onSaved(res.data);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  const processed = item.processingStatus === 'PROCESSED';
  return (
    <form onSubmit={save} className={`rounded-2xl border p-4 ${processed ? 'border-success/40 bg-success/5' : 'border-base-300'}`} noValidate>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-neutral">{item.categoryName}</p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-base-content/60">
            Collected: <b>{kg(item.actualWeight)}</b>
          </span>
          <span className={`badge badge-sm ${processed ? 'badge-success' : 'badge-ghost'}`}>{item.processingStatus}</span>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label-text-sm">Recyclable (kg)</label>
          <input type="number" min="0" step="0.01" className="input input-bordered input-sm w-full" value={v.recyclableWeight} onChange={(e) => setRecyclable(e.target.value)} />
        </div>
        <div>
          <label className="label-text-sm">Non-recyclable (kg)</label>
          <input type="number" min="0" step="0.01" className="input input-bordered input-sm w-full" value={v.nonRecyclableWeight} onChange={(e) => setV({ ...v, nonRecyclableWeight: e.target.value })} />
        </div>
        <div className="lg:col-span-2">
          <label className="label-text-sm">Recycling center (optional)</label>
          <select className="select select-bordered select-sm w-full" value={v.recyclingCenter} onChange={(e) => setV({ ...v, recyclingCenter: e.target.value })}>
            <option value="">None / not applicable</option>
            {centers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
                {c.acceptedCategories?.includes(item.categoryName) ? ' ✓' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <label className="label-text-sm">Processing notes</label>
          <input className="input input-bordered input-sm w-full" maxLength={500} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} placeholder="e.g. Sorted by colour, contaminated items removed" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs ${v.recyclableWeight !== '' && !matches ? 'text-error' : 'text-base-content/50'}`}>
          {rec} + {non} = {sum} kg / {item.actualWeight} kg {matches && v.recyclableWeight !== '' && <FiCheck className="inline text-success" />}
        </p>
        <button className="btn btn-primary btn-sm" disabled={busy}>
          {busy && <span className="loading loading-spinner loading-xs" />} {processed ? 'Update record' : 'Save as processed'}
        </button>
      </div>
      {err && <p className="field-error">{err}</p>}
    </form>
  );
}

export default function RecyclingPanel({ request, centers = [], onChange }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const allDone = request.items.every((i) => i.processingStatus === 'PROCESSED');
  const doneCount = request.items.filter((i) => i.processingStatus === 'PROCESSED').length;

  async function complete() {
    setBusy(true);
    try {
      const res = await api(`/api/operator/requests/${request._id}/complete`, { method: 'PATCH' });
      toast.success(res.message);
      setConfirm(false);
      onChange(res.data);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold text-neutral">
          <RiRecycleLine className="text-primary" /> Waste sorting &amp; recycling
        </h3>
        <span className="text-sm text-base-content/60">
          {doneCount} / {request.items.length} categories processed
        </span>
      </div>
      {request.items.map((item) => (
        <ItemForm key={`${item._id}-${item.processingStatus}`} request={request} item={item} centers={centers} onSaved={onChange} />
      ))}
      <button className="btn btn-success w-full text-white" disabled={!allDone} onClick={() => setConfirm(true)}>
        <FiCheckCircle /> Mark request as completed
      </button>
      {!allDone && <p className="text-center text-xs text-base-content/50">All categories must be processed before completing.</p>}
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={complete}
        loading={busy}
        danger={false}
        title="Complete this request?"
        confirmText="Complete"
        message="The customer will be notified and the recycling summary becomes final."
      />
    </div>
  );
}
