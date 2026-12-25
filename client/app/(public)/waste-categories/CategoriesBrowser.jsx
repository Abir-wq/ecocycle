'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FiArrowRight, FiCheck, FiSearch } from 'react-icons/fi';
import { Modal } from '@/components/ui/Common';
import { money } from '@/lib/format';

export default function CategoriesBrowser({ categories }) {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState('');
  const selectedSlug = params.get('c');
  const selected = categories.find((c) => c.slug === selectedSlug);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return categories;
    return categories.filter((c) => [c.name, c.description, ...(c.examples || [])].join(' ').toLowerCase().includes(s));
  }, [q, categories]);

  const open = (slug) => router.replace(`/waste-categories?c=${slug}`, { scroll: false });
  const close = () => router.replace('/waste-categories', { scroll: false });

  return (
    <>
      <label className="input input-bordered mx-auto flex w-full max-w-md items-center gap-2 rounded-full">
        <FiSearch className="text-base-content/50" />
        <input type="search" placeholder="Search e.g. bottle, phone, cardboard…" value={q} onChange={(e) => setQ(e.target.value)} className="grow" />
      </label>

      {list.length === 0 ? (
        <p className="mt-10 text-center text-base-content/60">No category matches “{q}”.</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <article key={c._id} className="card-soft group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
              <div className="h-48 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image} alt={c.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold text-neutral">{c.name}</h3>
                  <span className="badge badge-primary badge-soft shrink-0 font-semibold">{money(c.pricePerKg)}/kg</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-base-content/70">{c.description}</p>
                <div className="mt-3 flex flex-1 flex-wrap content-start gap-1.5">
                  {(c.examples || []).slice(0, 3).map((e) => <span key={e} className="badge badge-ghost badge-sm">{e}</span>)}
                  {(c.examples || []).length > 3 && <span className="badge badge-ghost badge-sm">+{c.examples.length - 3} more</span>}
                </div>
                <div className="mt-5 flex gap-2">
                  <button className="btn btn-outline btn-sm flex-1" onClick={() => open(c.slug)}>Details</button>
                  <Link href="/dashboard/request-pickup" className="btn btn-primary btn-sm flex-1">Request Pickup</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={close} title={selected?.name} size="max-w-2xl">
        {selected && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selected.image} alt={selected.name} className="h-56 w-full rounded-xl object-cover" />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="badge badge-primary badge-lg font-semibold">{money(selected.pricePerKg)} per kg</span>
              <span className="text-sm text-base-content/60">Price saved on your request when you submit</span>
            </div>
            <p className="mt-4 leading-relaxed text-base-content/80">{selected.description}</p>
            {selected.examples?.length > 0 && (
              <>
                <h4 className="mt-5 font-semibold text-neutral">Accepted examples</h4>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {selected.examples.map((e) => (
                    <li key={e} className="flex items-center gap-2 text-sm"><FiCheck className="text-primary" /> {e}</li>
                  ))}
                </ul>
              </>
            )}
            <div className="modal-action">
              <Link href="/dashboard/request-pickup" className="btn btn-primary">Request Pickup <FiArrowRight /></Link>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
