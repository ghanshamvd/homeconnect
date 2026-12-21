import './globals.css';
import 'leaflet/dist/leaflet.css';
import Navbar from '@/components/Navbar';
import { ToastProvider } from '@/components/ToastProvider';
import PropertyAssistant from '@/components/PropertyAssistant';

export const metadata = {
  title: 'HomeConnect — Buy, Sell & Rent Properties',
  description:
    'Discover verified homes, apartments, villas, plots, and commercial properties on an interactive map. Direct inquiries and WhatsApp connect.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#13232c',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="overflow-x-hidden">
      <body className="min-h-screen flex flex-col overflow-x-hidden bg-slate-50 text-slate-900 font-sans">
        <ToastProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <PropertyAssistant />
        </ToastProvider>
      </body>
    </html>
  );
}
