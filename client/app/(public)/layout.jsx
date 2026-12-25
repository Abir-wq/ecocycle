import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ChatWidget from '@/components/chat/ChatWidget';
import { getPublic } from '@/lib/server-api';

export default async function PublicLayout({ children }) {
  const categories = await getPublic('/api/categories', []);
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer categories={categories} />
      <ChatWidget />
    </div>
  );
}
