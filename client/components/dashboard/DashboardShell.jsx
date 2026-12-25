'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { FiGrid, FiPlusCircle, FiList, FiCreditCard, FiUser, FiTruck, FiLayers, FiUsers, FiMapPin, FiHome, FiMenu, FiLogOut, FiUserCheck } from 'react-icons/fi';
import { RiRecycleLine, RiBuilding2Line } from 'react-icons/ri';
import Logo from '@/components/Logo';
import NotificationBell from '@/components/NotificationBell';
import UserMenu, { Avatar } from '@/components/UserMenu';
import { useSession, signOut, ROLE_HOME } from '@/lib/auth-client';
import { clearToken } from '@/lib/api';

const NAV = {
  customer: [
    { href: '/dashboard', label: 'Overview', icon: FiGrid, exact: true },
    { href: '/dashboard/request-pickup', label: 'Request Pickup', icon: FiPlusCircle },
    { href: '/dashboard/requests', label: 'My Requests', icon: FiList },
    { href: '/dashboard/payments', label: 'Payment History', icon: FiCreditCard },
    { href: '/dashboard/profile', label: 'Profile', icon: FiUser },
  ],
  operator: [
    { href: '/operator/dashboard', label: 'Overview', icon: FiGrid },
    { href: '/operator/requests', label: 'Assigned Requests', icon: FiTruck },
    { href: '/operator/recycling', label: 'Sorting & Recycling', icon: RiRecycleLine },
    { href: '/operator/profile', label: 'Profile', icon: FiUser },
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Overview', icon: FiGrid },
    { href: '/admin/requests', label: 'Collection Requests', icon: FiList },
    { href: '/admin/categories', label: 'Waste Categories', icon: FiLayers },
    { href: '/admin/operators', label: 'Operators', icon: FiUserCheck },
    { href: '/admin/customers', label: 'Customers', icon: FiUsers },
    { href: '/admin/areas', label: 'Service Areas', icon: FiMapPin },
    { href: '/admin/centers', label: 'Recycling Centers', icon: RiBuilding2Line },
    { href: '/admin/profile', label: 'Profile', icon: FiUser },
  ],
};
const TITLES = { customer: 'Customer', operator: 'Operator', admin: 'Admin' };

export default function DashboardShell({ role, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  // Defence in depth: the proxy already enforces this on the server
  useEffect(() => {
    if (isPending) return;
    if (!user) router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    else if ((user.role || 'customer') !== role) router.replace('/access-denied');
  }, [isPending, user, role, router, pathname]);

  const close = () => {
    const el = document.getElementById('dash-drawer');
    if (el) el.checked = false;
  };

  async function logout() {
    await signOut();
    clearToken();
    router.push('/login');
    router.refresh();
  }

  if (isPending || !user || user.role !== role) {
    return (
      <div className="grid min-h-screen place-items-center bg-base-200">
        <div className="flex flex-col items-center gap-3">
          <span className="loading loading-ring loading-lg text-primary" />
          <p className="text-sm text-base-content/60">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  const items = NAV[role];
  const isActive = (it) => (it.exact || it.href.endsWith('/dashboard') ? pathname === it.href : pathname.startsWith(it.href));

  return (
    <div className="drawer lg:drawer-open">
      <input id="dash-drawer" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content flex min-h-screen min-w-0 flex-col bg-base-200">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-base-300 bg-base-100/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <label htmlFor="dash-drawer" className="btn btn-circle btn-ghost lg:hidden" aria-label="Open sidebar"><FiMenu className="text-xl" /></label>
            <span className="hidden text-sm text-base-content/60 sm:inline">{TITLES[role]} workspace</span>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/" className="btn btn-ghost btn-sm hidden sm:inline-flex"><FiHome /> Website</Link>
            <NotificationBell />
            <UserMenu user={user} />
          </div>
        </header>
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <div className="drawer-side z-40">
        <label htmlFor="dash-drawer" className="drawer-overlay" aria-label="Close sidebar" />
        <aside className="flex min-h-full w-72 flex-col border-r border-base-300 bg-base-100">
          <div className="flex h-16 items-center px-6"><Logo /></div>
          <div className="mx-4 mb-4 flex items-center gap-3 rounded-2xl bg-base-200 p-3">
            <Avatar user={user} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-neutral">{user.name}</p>
              <p className="text-xs capitalize text-primary">{role}</p>
            </div>
          </div>
          <ul className="menu w-full flex-1 gap-1 px-4">
            {items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} onClick={close} className={`rounded-xl py-2.5 ${isActive(it) ? 'menu-active bg-primary font-medium text-primary-content' : ''}`}>
                  <it.icon className="text-lg" /> {it.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="p-4">
            <button onClick={logout} className="btn btn-ghost w-full justify-start text-error"><FiLogOut /> Logout</button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export { ROLE_HOME };
