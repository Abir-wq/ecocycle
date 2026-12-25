import Image from 'next/image';
import Link from 'next/link';
import { FiArrowRight, FiCheckCircle, FiClock, FiCreditCard, FiMapPin, FiShield, FiTrendingUp, FiTruck, FiSend, FiThumbsUp, FiRefreshCw } from 'react-icons/fi';
import { RiRecycleLine, RiRobot2Line, RiLeafLine, RiDropLine, RiFlashlightLine } from 'react-icons/ri';
import Reveal from './Reveal';
import CategoryCard from '@/components/CategoryCard';
import { SITE } from '@/lib/site';

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-neutral">
      <Image src="/images/hero-banner.jpg" alt="Recycling bins with yellow lids lined up along a street for collection" fill priority sizes="100vw" className="-z-20 object-cover object-[50%_65%]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-emerald-950/95 via-emerald-950/80 to-emerald-950/30" />
      <div className="container-x flex min-h-[560px] items-center py-16 md:min-h-[640px] md:py-24">
        <div className="fade-up max-w-2xl">
          <span className="eyebrow bg-white/15 text-emerald-100"><RiLeafLine /> Smart waste collection</span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
            Clean streets start at <span className="text-emerald-300">your doorstep</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-emerald-50/90">
            Book a waste pickup in minutes, track every step from collection to recycling, and pay only for what is actually collected.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard/request-pickup" className="btn btn-primary btn-lg rounded-full px-7 shadow-lg shadow-black/30">
              Request Waste Pickup <FiArrowRight />
            </Link>
            <Link href="/services" className="btn btn-lg rounded-full border-white/70 bg-transparent px-7 text-white shadow-none hover:bg-white hover:text-neutral">
              Explore Services
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-emerald-50/90">
            {['Transparent per-kg pricing', 'Verified online payments', 'Recycling report for every pickup'].map((t) => (
              <li key={t} className="flex items-center gap-2"><FiCheckCircle className="text-emerald-300" /> {t}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function ImpactStrip({ impact }) {
  const items = [
    { label: 'Waste collected', value: `${(impact?.collectedKg || 0).toLocaleString()} kg`, icon: FiTruck },
    { label: 'Recycled', value: `${(impact?.recycledKg || 0).toLocaleString()} kg`, icon: RiRecycleLine },
    { label: 'Completed pickups', value: (impact?.completedPickups || 0).toLocaleString(), icon: FiCheckCircle },
    { label: 'Service areas', value: (impact?.areas || 0).toLocaleString(), icon: FiMapPin },
  ];
  return (
    <section className="bg-neutral py-10 text-neutral-content">
      <div className="container-x">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-emerald-300">Our impact so far · live from platform records</p>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {items.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08} className="text-center">
              <s.icon className="mx-auto text-2xl text-emerald-300" />
              <p className="mt-2 font-display text-3xl font-bold text-white">{s.value}</p>
              <p className="text-sm text-neutral-content/70">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoriesSection({ categories }) {
  return (
    <section className="section">
      <div className="container-x">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="eyebrow"><RiRecycleLine /> What we collect</span>
            <h2 className="section-title">Waste categories we accept</h2>
            <p className="section-lead">Sort it, book it, and we handle the rest. Each category goes to a specialised recycler.</p>
          </div>
          <Link href="/waste-categories" className="btn btn-ghost text-primary">View all <FiArrowRight /></Link>
        </div>
        {categories.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-base-200 p-8 text-center text-base-content/60">Categories are loading or temporarily unavailable.</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categories.slice(0, 8).map((c, i) => (
              <Reveal key={c._id} delay={(i % 4) * 0.06} className="h-full">
                <CategoryCard category={c} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const BENEFITS = [
  { icon: FiClock, title: 'Pickup on your schedule', text: 'Choose a date and a two-hour slot. Your operator confirms it and shows up on time.' },
  { icon: FiTrendingUp, title: 'Fair, transparent pricing', text: 'You see the per-kg price up front and pay only for the weight actually collected.' },
  { icon: FiShield, title: 'Secure online payments', text: 'Card payments through Stripe, verified on our server before anything is marked paid.' },
  { icon: RiRecycleLine, title: 'Proof of recycling', text: 'Every request ends with a report of how many kilograms were recycled and where.' },
  { icon: FiMapPin, title: 'Real-time tracking', text: 'Follow your request from approval to recycling with a clear status timeline.' },
  { icon: RiRobot2Line, title: 'AI recycling assistant', text: 'Not sure where an item goes? EcoBot explains categories and recycling instantly.' },
];

export function WhyChooseUs() {
  return (
    <section className="section bg-base-200">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Why choose us</span>
          <h2 className="section-title">Waste collection, done properly</h2>
          <p className="section-lead mx-auto">Built for households, shops and offices that want reliable pickups and real environmental impact.</p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={(i % 3) * 0.08} className="h-full">
              <div className="card-soft h-full p-6 transition hover:shadow-md">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-xl text-primary"><b.icon /></div>
                <h3 className="mt-5 text-lg font-semibold text-neutral">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-base-content/70">{b.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: FiSend, title: 'Submit a request', text: 'Pick categories, estimate weight, choose address and time.', color: 'bg-sky-500' },
  { icon: FiThumbsUp, title: 'Admin approves', text: 'We review it and assign a trained operator in your area.', color: 'bg-violet-500' },
  { icon: FiTruck, title: 'Operator collects', text: 'Waste is weighed on site and the actual weight recorded.', color: 'bg-amber-500' },
  { icon: FiCreditCard, title: 'Pay the fee', text: 'Final fee = actual kg × saved price. Pay securely online.', color: 'bg-emerald-600' },
  { icon: FiRefreshCw, title: 'Sorted & recycled', text: 'Waste is sorted and sent to certified recycling centres.', color: 'bg-teal-600' },
];

export function HowItWorks() {
  return (
    <section className="section">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">How it works</span>
          <h2 className="section-title">From your bin to a new product in 5 steps</h2>
        </div>
        <div className="relative mt-14 grid gap-8 md:grid-cols-5">
          <div className="absolute left-[10%] right-[10%] top-8 hidden h-0.5 border-t-2 border-dashed border-primary/30 md:block" />
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1} className="relative text-center">
              <div className={`relative mx-auto grid h-16 w-16 place-items-center rounded-2xl text-2xl text-white shadow-lg ${s.color}`}>
                <s.icon />
                <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-neutral text-xs font-bold text-white">{i + 1}</span>
              </div>
              <h3 className="mt-5 font-semibold text-neutral">{s.title}</h3>
              <p className="mx-auto mt-2 max-w-[14rem] text-sm text-base-content/70">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const FACTS = [
  { icon: RiFlashlightLine, value: '95%', text: 'less energy is needed to make aluminium from recycled cans than from raw ore.' },
  { icon: RiDropLine, value: '26,000 L', text: 'of water can be saved by recycling one tonne of paper instead of making it new.' },
  { icon: RiRecycleLine, value: '∞', text: 'Glass and metal can be recycled endlessly without losing quality.' },
];
const TIPS = ['Rinse containers before putting them in the recycling bag.', 'Keep paper dry and flatten cardboard boxes.', 'Never mix batteries or e-waste with household trash.', 'Compost food scraps to cut landfill methane.'];

export function Awareness() {
  return (
    <section className="section bg-gradient-to-br from-emerald-900 to-teal-900 text-white">
      <div className="container-x grid gap-12 lg:grid-cols-2">
        <Reveal>
          <span className="eyebrow bg-white/10 text-emerald-200"><RiLeafLine /> Recycling awareness</span>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Every sorted bag makes a measurable difference</h2>
          <p className="mt-4 max-w-xl text-emerald-50/80">
            Mixed waste clogs drains, pollutes rivers and fills landfills. Separating waste at home is the single most effective thing a household can
            do to help.
          </p>
          <ul className="mt-6 space-y-3">
            {TIPS.map((t) => (
              <li key={t} className="flex gap-3 text-emerald-50/90"><FiCheckCircle className="mt-1 shrink-0 text-emerald-300" /> {t}</li>
            ))}
          </ul>
        </Reveal>
        <div className="grid gap-4">
          {FACTS.map((f, i) => (
            <Reveal key={f.value} delay={i * 0.1}>
              <div className="flex items-center gap-5 rounded-2xl bg-white/10 p-6 backdrop-blur">
                <f.icon className="shrink-0 text-3xl text-emerald-300" />
                <div>
                  <p className="font-display text-3xl font-bold">{f.value}</p>
                  <p className="text-sm text-emerald-50/80">{f.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AssistantCta() {
  return (
    <section className="section">
      <div className="container-x">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-primary-content md:px-14">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
            <div className="absolute -bottom-20 right-40 h-48 w-48 rounded-full bg-white/10" />
            <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-emerald-100"><RiRobot2Line /> Meet EcoBot</p>
                <h2 className="mt-2 text-3xl font-bold text-white">Not sure which bin it goes in? Just ask.</h2>
                <p className="mt-3 max-w-xl text-emerald-50/90">Our AI assistant suggests the right category, explains how materials are recycled and walks you through booking a pickup.</p>
              </div>
              <Link href="/assistant" className="btn btn-lg rounded-full border-0 bg-white px-8 text-primary hover:bg-emerald-50">Chat with EcoBot</Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const FAQS = [
  ['How is the collection fee calculated?', 'When you submit a request we save the current price per kg for each category. After pickup the operator records the actual weight, and the final fee is actual weight × saved price, calculated by our server.'],
  ['Can I cancel a request?', 'Yes, while it is Requested, Approved or Scheduled. Once collection has started it can no longer be cancelled.'],
  ['Which payment methods are accepted?', 'We accept debit and credit cards through Stripe secure checkout. A payment only counts as paid after our server verifies it with the gateway.'],
  ['How do I know my waste was recycled?', 'After processing, your request shows a recycling summary per category: recyclable kg, non-recyclable kg and the recycling centre used.'],
  ['Do you serve my area?', 'Pickup is available in all active service areas listed in the request form. We are expanding every month.'],
];

export function Faq() {
  return (
    <section className="section bg-base-200">
      <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.5fr]">
        <Reveal>
          <span className="eyebrow">FAQ</span>
          <h2 className="section-title">Questions, answered</h2>
          <p className="section-lead">Can&apos;t find what you need? Email {SITE.email} or ask EcoBot.</p>
        </Reveal>
        <div className="space-y-3">
          {FAQS.map(([q, a], i) => (
            <div key={q} className="collapse collapse-plus card-soft">
              <input type="radio" name="faq" defaultChecked={i === 0} aria-label={q} />
              <div className="collapse-title font-semibold text-neutral">{q}</div>
              <div className="collapse-content text-sm leading-relaxed text-base-content/70"><p>{a}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
