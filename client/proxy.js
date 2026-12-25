import { NextResponse } from 'next/server';
import { auth, ROLE_HOME } from '@/lib/auth';

const AREAS = [
  { prefix: '/admin', role: 'admin' },
  { prefix: '/operator', role: 'operator' },
  { prefix: '/dashboard', role: 'customer' },
];

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  const user = session?.user;

  // Logged-in users don't need login/register: send them to their own dashboard
  if (pathname === '/login' || pathname === '/register') {
    if (user) return NextResponse.redirect(new URL(ROLE_HOME[user.role] || '/dashboard', request.url));
    return NextResponse.next();
  }

  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`));
  if (!area) return NextResponse.next();

  if (!user) {
    const url = new URL('/login', request.url);
    url.searchParams.set('redirect', pathname + search);
    return NextResponse.redirect(url);
  }
  if (user.isActive === false) return NextResponse.redirect(new URL('/unauthorized', request.url));
  if ((user.role || 'customer') !== area.role) {
    const url = new URL('/access-denied', request.url);
    url.searchParams.set('from', pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/operator/:path*', '/admin/:path*', '/login', '/register'],
};
