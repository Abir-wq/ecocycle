import AuthCard from '@/components/AuthCard';
import RegisterForm from './RegisterForm';

export const metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <AuthCard title="Create your account" subtitle="Register as a customer to start booking waste pickups.">
      <RegisterForm />
    </AuthCard>
  );
}
