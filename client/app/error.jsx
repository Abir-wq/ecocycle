'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import ErrorScreen from '@/components/ErrorScreen';

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorScreen code="500" title="Something went wrong" message="An unexpected error occurred on our side. Please try again in a moment.">
      <button className="btn btn-primary" onClick={() => reset()}>Try again</button>
      <Link href="/" className="btn btn-ghost">Go home</Link>
    </ErrorScreen>
  );
}
