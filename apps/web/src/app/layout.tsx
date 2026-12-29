import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cauvery College, Gonikoppal | Kodagu',
  description: 'Cauvery College, Gonikoppal: undergraduate programmes, admissions and campus life. Affiliated to Kodagu University.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
