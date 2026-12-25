'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiGrid, FiLogOut, FiUser } from 'react-icons/fi';
import { signOut, ROLE_HOME } from '@/lib/auth-client';
import { clearToken } from '@/lib/api';

export function Avatar({ user, size = 'w-10' }) {
  const initials = (user?.name || '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className={`avatar ${user?.image ? '' : 'avatar-placeholder'}`}>
      <div className={`${size} rounded-full ${user?.image ? '' : 'bg-primary text-primary-content'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {user?.image ? <img src={user.image} alt={user.name} referrerPolicy="no-referrer" /> : <span className="text-sm font-semibold">{initials}</span>}
      </div>
    </div>
  );
}

const PROFILE = { customer: '/dashboard/profile', operator: '/operator/profile', admin: '/admin/profile' };

export default function UserMenu({ user }) {
  const router = useRouter();
  const role = user.role || 'customer';
  async function logout() {
    await signOut();
    clearToken();
    router.push('/login');
    router.refresh();
  }
  return (
    <div className="dropdown dropdown-end">
      <button tabIndex={0} className="btn btn-ghost h-auto min-h-0 gap-2 rounded-full p-1 pr-2" aria-label="Open profile menu">
        <Avatar user={user} size="w-9" />
        <span className="hidden max-w-28 truncate text-sm font-medium lg:inline">{user.name?.split(' ')[0]}</span>
      </button>
      <ul tabIndex={0} className="menu dropdown-content z-50 mt-3 w-60 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-xl">
        <li className="menu-title px-3 py-2">
          <p className="truncate font-semibold normal-case text-neutral">{user.name}</p>
          <p className="truncate text-xs font-normal normal-case">{user.email}</p>
          <span className="badge badge-primary badge-soft badge-sm mt-1 capitalize">{role}</span>
        </li>
        <li>
          <Link href={ROLE_HOME[role]}>
            <FiGrid /> Dashboard
          </Link>
        </li>
        <li>
          <Link href={PROFILE[role]}>
            <FiUser /> Profile
          </Link>
        </li>
        <li>
          <button onClick={logout} className="text-error">
            <FiLogOut /> Logout
          </button>
        </li>
      </ul>
    </div>
  );
}
