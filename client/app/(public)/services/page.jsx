import Link from 'next/link';
import { FiArrowRight, FiHome, FiBriefcase, FiCalendar, FiBarChart2 } from 'react-icons/fi';
import { getPublic } from '@/lib/server-api';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/home/Reveal';
import { money } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Our Services' };

const MODELS = [
  { icon: FiHome, title: 'Household pickup', text: 'Doorstep collection for homes and apartments. Combine several categories in one request.' },
  { icon: FiBriefcase, title: 'Business & office', text: 'Bulk collection for shops, offices and restaurants with itemised invoices.' },
  { icon: FiCalendar, title: 'Scheduled slots', text: 'Pick a date and a two-hour slot. Your operator confirms or reschedules it.' },
  { icon: FiBarChart2, title: 'Recycling reports', text: 'See recyclable and non-recyclable weights for every completed pickup.' },
];

export default async function ServicesPage() {
  const categories = await getPublic('/api/categories', []);
  return (
    <>
      <PageHero eyebrow="Our services" title="Collection services for every kind of waste" text="Every active waste category is a collection service with its own recycling partner and transparent per-kg price." />

      <section className="section">
        <div className="container-x">
          <h2 className="section-title">Available collection services</h2>
          <p className="section-lead">Prices are per kilogram and saved on your request at the time you submit it.</p>
          {categories.length === 0 ? (
            <p className="mt-10 rounded-2xl bg-base-200 p-8 text-center text-base-content/60">No services are available right now. Please check back soon.</p>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {categories.map((c, i) => (
                <Reveal key={c._id} delay={(i % 2) * 0.08} className="h-full">
                  <article className="card-soft flex h-full flex-col overflow-hidden sm:flex-row">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.image} alt={c.name} className="h-48 w-full object-cover sm:h-auto sm:w-48" loading="lazy" />
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-xl font-semibold text-neutral">{c.name} collection</h3>
                        <span className="badge badge-primary badge-soft shrink-0 font-semibold">{money(c.pricePerKg)}/kg</span>
                      </div>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-base-content/70">{c.description}</p>
                      {c.examples?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {c.examples.slice(0, 4).map((e) => <span key={e} className="badge badge-ghost badge-sm">{e}</span>)}
                        </div>
                      )}
                      <Link href="/dashboard/request-pickup" className="btn btn-primary btn-sm mt-5 self-start rounded-full">Request Pickup <FiArrowRight /></Link>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section bg-base-200">
        <div className="container-x">
          <h2 className="section-title text-center">How we serve you</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {MODELS.map((m, i) => (
              <Reveal key={m.title} delay={i * 0.08} className="h-full">
                <div className="card-soft h-full p-6">
                  <div className="grid h-12 w-12 place-items-center rounded-xl bg-secondary/10 text-xl text-secondary"><m.icon /></div>
                  <h3 className="mt-4 font-semibold text-neutral">{m.title}</h3>
                  <p className="mt-2 text-sm text-base-content/70">{m.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link href="/dashboard/request-pickup" className="btn btn-primary btn-lg rounded-full px-8">Request a Pickup <FiArrowRight /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
