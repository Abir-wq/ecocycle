import Link from 'next/link';
import ErrorScreen from '@/components/ErrorScreen';

export const metadata = { title: 'Access denied' };

export default function AccessDenied() {
  return (
    <ErrorScreen code="403" title="Access denied" message="Your account role doesn't have permission to open this page. If you think this is a mistake, contact the administrator.">
      <Link href="/auth/redirect" className="btn btn-primary">Go to my dashboard</Link>
      <Link href="/" className="btn btn-ghost">Go home</Link>
    </ErrorScreen>
  );
}
