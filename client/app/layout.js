import { Inter, Outfit } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import './globals.css';

const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const heading = Outfit({ subsets: ['latin'], variable: '--font-heading', display: 'swap' });

export const metadata = {
  title: { default: 'EcoCycle | Smart Waste Collection & Recycling', template: '%s | EcoCycle' },
  description:
    'Request doorstep waste pickup, track collection in real time, pay online and see exactly how much of your waste gets recycled.',
  icons: { icon: '/logo.svg' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="ecocycle" className={`${body.variable} ${heading.variable}`}>
      <body className="min-h-screen font-sans">
        {children}
        <Toaster position="top-right" toastOptions={{ duration: 3500, style: { borderRadius: '12px', fontSize: '14px' } }} />
      </body>
    </html>
  );
}
