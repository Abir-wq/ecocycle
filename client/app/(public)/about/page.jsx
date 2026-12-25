import Link from 'next/link';
import { FiTarget, FiEye, FiUsers, FiHeart } from 'react-icons/fi';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/home/Reveal';
import { getPublic } from '@/lib/server-api';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'About Us' };

const VALUES = [
  { icon: FiTarget, title: 'Our mission', text: 'Make responsible waste disposal as easy as ordering food, for every household and business.' },
  { icon: FiEye, title: 'Our vision', text: 'Cities where nothing recyclable ends up in a landfill, drain or river.' },
  { icon: FiUsers, title: 'Our people', text: 'Trained, fairly paid collection operators who know their neighbourhoods.' },
  { icon: FiHeart, title: 'Our promise', text: 'Honest weights, transparent prices and a recycling report for every pickup.' },
];

export default async function AboutPage() {
  const impact = await getPublic('/api/impact', null);
  return (
    <>
      <PageHero eyebrow="About EcoCycle" title="We're building a cleaner way to deal with waste" text="EcoCycle is a waste collection and recycling platform connecting customers, operators and certified recycling centres." />
      <section className="section">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="section-title">Why we started</h2>
            <p className="mt-4 leading-relaxed text-base-content/75">
              Most household waste is still dumped unsorted. Valuable plastic, paper and metal get mixed with food scraps, and recycling becomes expensive or impossible. People want to do the right thing, but booking a reliable collector is hard and nobody knows what happens to the waste afterwards.
            </p>
            <p className="mt-4 leading-relaxed text-base-content/75">
              EcoCycle fixes that with a simple flow: customers request a pickup, admins assign a nearby operator, waste is weighed and paid for transparently, and every kilogram is tracked to a recycling centre.
            </p>
            <Link href="/register" className="btn btn-primary mt-6 rounded-full">Join EcoCycle</Link>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Registered customers', impact?.customers ?? 0],
                ['Active service areas', impact?.areas ?? 0],
                ['Kg collected', impact?.collectedKg ?? 0],
                ['Kg recycled', impact?.recycledKg ?? 0],
              ].map(([l, v]) => (
                <div key={l} className="card-soft p-6 text-center">
                  <p className="font-display text-3xl font-bold text-primary">{Number(v).toLocaleString()}</p>
                  <p className="mt-1 text-sm text-base-content/60">{l}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
      <section className="section bg-base-200">
        <div className="container-x grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.08} className="h-full">
              <div className="card-soft h-full p-6">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-xl text-primary"><v.icon /></div>
                <h3 className="mt-4 font-semibold text-neutral">{v.title}</h3>
                <p className="mt-2 text-sm text-base-content/70">{v.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
