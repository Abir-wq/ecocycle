import DashboardShell from '@/components/dashboard/DashboardShell';

export const metadata = { title: { default: 'Dashboard', template: '%s | EcoCycle Dashboard' } };

export default function Layout({ children }) {
  return <DashboardShell role="operator">{children}</DashboardShell>;
}
