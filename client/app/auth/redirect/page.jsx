'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, ROLE_HOME } from '@/lib/auth-client';

/** Landing page after social login: send the user to their role's dashboard. */
export default function AuthRedirect() {
  const { data, isPending } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (isPending) return;
    router.replace(data?.user ? ROLE_HOME[data.user.role] || '/dashboard' : '/login');
  }, [data, isPending, router]);
  return (
    <div className="grid min-h-screen place-items-center">
      <span className="loading loading-spinner loading-lg text-primary" />
    </div>
  );
}
