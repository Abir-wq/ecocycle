import Link from 'next/link';
import ErrorScreen from '@/components/ErrorScreen';

export const metadata = { title: 'Unauthorized' };

export default function Unauthorized() {
  return (
    <ErrorScreen code="401" title="Please sign in to continue" message="Your session has expired, your account is inactive, or you need to log in to view this page.">
      <Link href="/login" className="btn btn-primary">Login</Link>
      <Link href="/" className="btn btn-ghost">Go home</Link>
    </ErrorScreen>
  );
}
