import './globals.css';
import 'leaflet/dist/leaflet.css';
import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import Navbar from '@/components/Navbar';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' });
const body = Figtree({ subsets: ['latin'], variable: '--font-body' });

export const metadata = {
  title: 'NestMap: buy, sell and rent property on the map',
  description: 'Browse homes, flats and plots for sale or rent, see exactly where they are, and list your own property.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
