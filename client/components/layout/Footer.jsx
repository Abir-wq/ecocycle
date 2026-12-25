import Link from 'next/link';
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaYoutube } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { FiMail, FiPhone, FiMapPin } from 'react-icons/fi';
import Logo from '@/components/Logo';
import { SITE } from '@/lib/site';

export default function Footer({ categories = [] }) {
  const year = new Date().getFullYear();
  const cats = categories.length ? categories.slice(0, 6) : null;
  return (
    <footer className="bg-neutral text-neutral-content">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-neutral-content/70">
            EcoCycle connects households and businesses with reliable doorstep waste collection, transparent pricing and certified recycling, so less
            waste ends up in landfills and rivers.
          </p>
          <div className="mt-6 flex gap-2">
            {[
              [FaFacebookF, SITE.social.facebook, 'Facebook'],
              [FaXTwitter, SITE.social.x, 'X'],
              [FaInstagram, SITE.social.instagram, 'Instagram'],
              [FaLinkedinIn, SITE.social.linkedin, 'LinkedIn'],
              [FaYoutube, SITE.social.youtube, 'YouTube'],
            ].filter(([, href]) => href).map(([Icon, href, label]) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-primary">
                <Icon className="text-sm" />
              </a>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2">
          <h4 className="font-semibold text-white">Quick links</h4>
          <ul className="mt-4 space-y-2 text-sm text-neutral-content/70">
            {[['/', 'Home'], ['/about', 'About Us'], ['/services', 'Services'], ['/waste-categories', 'Waste Categories'], ['/assistant', 'AI Assistant'], ['/register', 'Create account']].map(([h, l]) => (
              <li key={h}><Link href={h} className="hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h4 className="font-semibold text-white">Waste categories</h4>
          <ul className="mt-4 space-y-2 text-sm text-neutral-content/70">
            {cats
              ? cats.map((c) => (
                  <li key={c._id}><Link href={`/waste-categories?c=${c.slug}`} className="hover:text-white">{c.name}</Link></li>
                ))
              : <li><Link href="/waste-categories" className="hover:text-white">Browse all categories</Link></li>}
          </ul>
        </div>

        <div className="lg:col-span-3">
          <h4 className="font-semibold text-white">Contact</h4>
          <ul className="mt-4 space-y-3 text-sm text-neutral-content/70">
            <li className="flex gap-3"><FiMapPin className="mt-0.5 shrink-0" /> {SITE.address}</li>
            <li><a href={`mailto:${SITE.email}`} className="flex gap-3 hover:text-white"><FiMail className="mt-0.5 shrink-0" /> {SITE.email}</a></li>
            <li><a href={`tel:${SITE.phone.replace(/[^+\d]/g, '')}`} className="flex gap-3 hover:text-white"><FiPhone className="mt-0.5 shrink-0" /> {SITE.phone}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-neutral-content/60 sm:flex-row">
          <p>© {year} EcoCycle. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
