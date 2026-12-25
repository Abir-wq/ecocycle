'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { FiCheck, FiArrowLeft, FiArrowRight, FiCheckCircle, FiMapPin, FiCalendar } from 'react-icons/fi';
import { useApi } from '@/hooks/useApi';
import { api } from '@/lib/api';
import { money, kg, date, TIME_SLOTS, todayISO } from '@/lib/format';
import { PageHeader, ErrorState, EmptyState } from '@/components/ui/Common';
import { GridSkeleton } from '@/components/ui/Skeletons';
import ImageUpload from '@/components/ui/ImageUpload';

const STEPS = ['Categories', 'Quantities', 'Pickup info', 'Review'];

const qtySchema = z.object({
  estimatedWeight: z.coerce.number({ message: 'Enter a weight' }).min(0.5, 'Minimum 0.5 kg').max(5000, 'Maximum 5000 kg'),
  description: z.string().max(300, 'Max 300 characters').optional(),
});
const pickupSchema = z.object({
  address: z.string().trim().min(5, 'Enter the full pickup address'),
  area: z.string().min(1, 'Select your service area'),
  preferredDate: z.string().min(1, 'Choose a preferred date').refine((d) => d >= todayISO(), 'Date cannot be in the past'),
  preferredTimeSlot: z.enum(TIME_SLOTS, { message: 'Choose a time slot' }),
  instructions: z.string().max(500, 'Max 500 characters').optional(),
});

export default function RequestPickupPage() {
  const router = useRouter();
  const cats = useApi('/api/categories', { auth: false });
  const areas = useApi('/api/areas', { auth: false });
  const profile = useApi('/api/profile');
  const [step, setStep] = useState(0);
  const [items, setItems] = useState({}); // categoryId -> {estimatedWeight, description, image}
  const [pickup, setPickup] = useState({ address: '', area: '', preferredDate: '', preferredTimeSlot: '', instructions: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch / sync from external data
    if (profile.data?.address) setPickup((p) => (p.address ? p : { ...p, address: profile.data.address }));
  }, [profile.data]);

  const categories = cats.data || [];
  const selected = categories.filter((c) => items[c._id]);
  const estimate = useMemo(
    () => selected.reduce((s, c) => s + (Number(items[c._id]?.estimatedWeight) || 0) * c.pricePerKg, 0),
    [selected, items]
  );
  const area = (areas.data || []).find((a) => a._id === pickup.area);

  function toggle(c) {
    setItems((prev) => {
      const next = { ...prev };
      if (next[c._id]) delete next[c._id];
      else next[c._id] = { estimatedWeight: '', description: '', image: '' };
      return next;
    });
  }
  const setItem = (id, k, v) => setItems((p) => ({ ...p, [id]: { ...p[id], [k]: v } }));

  function validate(s) {
    const e = {};
    if (s === 0 && selected.length === 0) e._ = 'Select at least one waste category';
    if (s === 1)
      selected.forEach((c) => {
        const r = qtySchema.safeParse(items[c._id]);
        if (!r.success) e[c._id] = r.error.issues[0].message;
      });
    if (s === 2) {
      const r = pickupSchema.safeParse(pickup);
      if (!r.success) r.error.issues.forEach((i) => (e[i.path[0]] ??= i.message));
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }
  const next = () => validate(step) && setStep((s) => s + 1);

  async function submit() {
    if (![0, 1, 2].every((s) => validate(s))) return toast.error('Please review the form');
    setSubmitting(true);
    try {
      const res = await api('/api/customer/requests', {
        method: 'POST',
        body: {
          items: selected.map((c) => ({ category: c._id, estimatedWeight: Number(items[c._id].estimatedWeight), description: items[c._id].description, image: items[c._id].image })),
          pickup,
        },
      });
      setDone(res.data);
      toast.success('Pickup request submitted!');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (done)
    return (
      <div className="card-soft mx-auto max-w-xl p-10 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/10 text-3xl text-success"><FiCheckCircle /></div>
        <h1 className="mt-5 text-2xl font-bold text-neutral">Request submitted</h1>
        <p className="mt-2 text-base-content/70">Your request number is</p>
        <p className="mt-1 font-mono text-xl font-bold text-primary">{done.requestNumber}</p>
        <p className="mt-4 text-sm text-base-content/60">An admin will review it and assign an operator. You&apos;ll get a notification at every step.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/dashboard/requests/${done._id}`} className="btn btn-primary">Track request</Link>
          <button className="btn btn-ghost" onClick={() => { setDone(null); setItems({}); setStep(0); }}>New request</button>
        </div>
      </div>
    );

  const loading = cats.loading || areas.loading;
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Request waste collection" subtitle="Four quick steps. You only pay for the actual weight collected." />
      <ul className="steps steps-horizontal mb-8 w-full text-xs sm:text-sm">
        {STEPS.map((s, i) => (
          <li key={s} className={`step ${i <= step ? 'step-primary' : ''}`}>{s}</li>
        ))}
      </ul>

      {cats.error && <ErrorState error={cats.error} onRetry={cats.reload} />}
      {loading ? (
        <GridSkeleton count={3} />
      ) : (
        <div className="card-soft p-5 sm:p-8">
          {step === 0 && (
            <>
              <h2 className="text-lg font-semibold text-neutral">1. Select waste categories</h2>
              <p className="text-sm text-base-content/60">You can select several categories in one request.</p>
              {categories.length === 0 ? (
                <div className="mt-6"><EmptyState title="No categories available" message="Please check back later." /></div>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((c) => {
                    const on = Boolean(items[c._id]);
                    return (
                      <button
                        type="button"
                        key={c._id}
                        onClick={() => toggle(c)}
                        aria-pressed={on}
                        className={`relative flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${on ? 'border-primary bg-primary/5' : 'border-base-300 hover:border-primary/40'}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                        <div className="min-w-0">
                          <p className="font-semibold text-neutral">{c.name}</p>
                          <p className="text-sm text-primary">{money(c.pricePerKg)}/kg</p>
                        </div>
                        <span className={`absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full border-2 text-xs ${on ? 'border-primary bg-primary text-white' : 'border-base-300'}`}>
                          {on && <FiCheck />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {errors._ && <p className="field-error mt-3 text-sm">{errors._}</p>}
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="text-lg font-semibold text-neutral">2. Estimated quantity</h2>
              <p className="text-sm text-base-content/60">Estimates are for planning only. The operator weighs the waste at pickup.</p>
              <div className="mt-6 space-y-4">
                {selected.map((c) => (
                  <div key={c._id} className="rounded-2xl border border-base-300 p-4">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <p className="font-semibold text-neutral">{c.name}</p>
                      <span className="ml-auto text-sm text-base-content/60">{money(c.pricePerKg)}/kg</span>
                    </div>
                    <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr_120px]">
                      <div>
                        <label className="label-text-sm" htmlFor={`w-${c._id}`}>Estimated weight (kg) *</label>
                        <input id={`w-${c._id}`} type="number" min="0.5" step="0.5" className={`input input-bordered w-full ${errors[c._id] ? 'input-error' : ''}`} value={items[c._id].estimatedWeight} onChange={(e) => setItem(c._id, 'estimatedWeight', e.target.value)} />
                        {errors[c._id] && <p className="field-error">{errors[c._id]}</p>}
                      </div>
                      <div>
                        <label className="label-text-sm" htmlFor={`d-${c._id}`}>Description (optional)</label>
                        <textarea id={`d-${c._id}`} rows={2} maxLength={300} className="textarea textarea-bordered w-full" placeholder="e.g. 2 bags of PET bottles" value={items[c._id].description} onChange={(e) => setItem(c._id, 'description', e.target.value)} />
                      </div>
                      <div>
                        <span className="label-text-sm">Photo (optional)</span>
                        <ImageUpload compact folder="waste" value={items[c._id].image} onChange={(u) => setItem(c._id, 'image', u)} label="Add" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-lg font-semibold text-neutral">3. Pickup information</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="label-text-sm" htmlFor="addr">Pickup address *</label>
                  <textarea id="addr" rows={2} className={`textarea textarea-bordered w-full ${errors.address ? 'textarea-error' : ''}`} placeholder="House, road, block, landmark" value={pickup.address} onChange={(e) => setPickup({ ...pickup, address: e.target.value })} />
                  {errors.address && <p className="field-error">{errors.address}</p>}
                </div>
                <div>
                  <label className="label-text-sm" htmlFor="area">City / area *</label>
                  <select id="area" className={`select select-bordered w-full ${errors.area ? 'select-error' : ''}`} value={pickup.area} onChange={(e) => setPickup({ ...pickup, area: e.target.value })}>
                    <option value="">Select service area</option>
                    {(areas.data || []).map((a) => <option key={a._id} value={a._id}>{a.name}, {a.city}</option>)}
                  </select>
                  {errors.area && <p className="field-error">{errors.area}</p>}
                  {!areas.data?.length && <p className="mt-1 text-xs text-warning">No active service areas right now.</p>}
                </div>
                <div>
                  <label className="label-text-sm" htmlFor="pdate">Preferred pickup date *</label>
                  <input id="pdate" type="date" min={todayISO()} className={`input input-bordered w-full ${errors.preferredDate ? 'input-error' : ''}`} value={pickup.preferredDate} onChange={(e) => setPickup({ ...pickup, preferredDate: e.target.value })} />
                  {errors.preferredDate && <p className="field-error">{errors.preferredDate}</p>}
                </div>
                <div className="md:col-span-2">
                  <span className="label-text-sm">Preferred time slot *</span>
                  <div className="flex flex-wrap gap-2">
                    {TIME_SLOTS.map((t) => (
                      <button type="button" key={t} onClick={() => setPickup({ ...pickup, preferredTimeSlot: t })} className={`btn btn-sm ${pickup.preferredTimeSlot === t ? 'btn-primary' : 'btn-outline'}`}>{t}</button>
                    ))}
                  </div>
                  {errors.preferredTimeSlot && <p className="field-error">{errors.preferredTimeSlot}</p>}
                </div>
                <div className="md:col-span-2">
                  <label className="label-text-sm" htmlFor="instr">Additional instructions (optional)</label>
                  <textarea id="instr" rows={2} maxLength={500} className="textarea textarea-bordered w-full" placeholder="e.g. Call before arriving, gate code 1234" value={pickup.instructions} onChange={(e) => setPickup({ ...pickup, instructions: e.target.value })} />
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="text-lg font-semibold text-neutral">4. Review your request</h2>
              <div className="mt-6 overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Category</th><th className="text-right">Est. weight</th><th className="text-right">Unit price</th><th className="text-right">Subtotal</th></tr></thead>
                  <tbody>
                    {selected.map((c) => (
                      <tr key={c._id}>
                        <td className="font-medium">{c.name}</td>
                        <td className="text-right">{kg(items[c._id].estimatedWeight)}</td>
                        <td className="text-right">{money(c.pricePerKg)}/kg</td>
                        <td className="text-right">{money(Number(items[c._id].estimatedWeight) * c.pricePerKg)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr><td colSpan={3} className="text-right text-base text-neutral">Estimated collection fee</td><td className="text-right text-base font-bold text-primary">{money(estimate)}</td></tr>
                  </tfoot>
                </table>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-base-200 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-neutral"><FiMapPin /> Pickup address</p>
                  <p className="mt-1 text-sm text-base-content/70">{pickup.address}</p>
                  <p className="text-sm text-base-content/70">{area?.name}, {area?.city}</p>
                </div>
                <div className="rounded-2xl bg-base-200 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-neutral"><FiCalendar /> Preferred date &amp; time</p>
                  <p className="mt-1 text-sm text-base-content/70">{date(pickup.preferredDate)} · {pickup.preferredTimeSlot}</p>
                  {pickup.instructions && <p className="mt-1 text-xs text-base-content/60">“{pickup.instructions}”</p>}
                </div>
              </div>
              <p className="mt-4 text-xs text-base-content/50">Prices shown are the current rates set by EcoCycle. They are saved with your request; the final fee uses the actual collected weight.</p>
            </>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-base-200 pt-6">
            <button type="button" className="btn btn-ghost" disabled={step === 0 || submitting} onClick={() => setStep((s) => s - 1)}><FiArrowLeft /> Back</button>
            <div className="flex items-center gap-4">
              {selected.length > 0 && <span className="hidden text-sm text-base-content/60 sm:inline">Estimate: <b className="text-primary">{money(estimate)}</b></span>}
              {step < 3 ? (
                <button type="button" className="btn btn-primary" onClick={next}>Continue <FiArrowRight /></button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={submit} disabled={submitting}>
                  {submitting && <span className="loading loading-spinner loading-sm" />} Submit request
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
