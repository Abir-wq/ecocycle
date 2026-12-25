'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FiMenu, FiX, FiGrid } from 'react-icons/fi';
import Logo from '@/components/Logo';
import UserMenu from '@/components/UserMenu';
import NotificationBell from '@/components/NotificationBell';
import { useSession, ROLE_HOME } from '@/lib/auth-client';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services' },
  { href: '/waste-categories', label: 'Categories' },
  { href: '/assistant', label: 'AI Assistant' },
];

export default function Navbar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const [openFor, setOpenFor] = useState(null);
  const open = openFor === pathname;
  const setOpen = (fn) => setOpenFor((cur) => ((typeof fn === 'function' ? fn(cur === pathname) : fn) ? pathname : null));
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className={`sticky top-0 z-40 transition-all ${scrolled ? 'border-b border-base-300 bg-base-100/90 shadow-sm backdrop-blur' : 'bg-base-100'}`}>
      <nav className="container-x flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <Logo />
        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${isActive(l.href) ? 'bg-primary/10 text-primary' : 'text-base-content/75 hover:text-primary'}`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1 sm:gap-2">
          {isPending ? (
            <div className="skeleton h-9 w-28 rounded-full" />
          ) : user ? (
            <>
              <Link href={ROLE_HOME[user.role] || '/dashboard'} className="btn btn-primary btn-sm hidden rounded-full sm:inline-flex">
                <FiGrid /> Dashboard
              </Link>
              <NotificationBell />
              <UserMenu user={user} />
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="btn btn-ghost btn-sm rounded-full">
                Login
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm rounded-full px-5">
                Register
              </Link>
            </div>
          )}
          <button className="btn btn-circle btn-ghost lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <FiX className="text-xl" /> : <FiMenu className="text-xl" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-base-300 bg-base-100 lg:hidden">
          <ul className="container-x flex flex-col gap-1 py-4">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`block rounded-xl px-4 py-3 font-medium ${isActive(l.href) ? 'bg-primary/10 text-primary' : 'hover:bg-base-200'}`}>
                  {l.label}
                </Link>
              </li>
            ))}
            {user ? (
              <li>
                <Link href={ROLE_HOME[user.role] || '/dashboard'} className="btn btn-primary mt-2 w-full">
                  <FiGrid /> Dashboard
                </Link>
              </li>
            ) : (
              <li className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/login" className="btn btn-outline">
                  Login
                </Link>
                <Link href="/register" className="btn btn-primary">
                  Register
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </header>
  );
}
