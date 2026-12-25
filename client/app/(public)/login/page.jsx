import { Suspense } from 'react';
import AuthCard from '@/components/AuthCard';
import LoginForm from './LoginForm';

export const metadata = { title: 'Login' };

export default function LoginPage() {
  return (
    <AuthCard title="Welcome back" subtitle="Log in to manage your pickups and payments.">
      <Suspense fallback={<div className="skeleton h-72 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
