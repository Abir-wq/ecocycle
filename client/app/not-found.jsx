import ErrorScreen from '@/components/ErrorScreen';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return <ErrorScreen code="404" title="This page went to the recycling bin" message="The page you're looking for doesn't exist or has been moved." />;
}
