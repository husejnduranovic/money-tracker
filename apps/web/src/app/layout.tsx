import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import { bs } from '@/text/bs';
import '../theme.css';

// latin-ext contains č, ć, đ, š and ž.
const geist = Geist({ subsets: ['latin', 'latin-ext'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: { default: bs.appName, template: `%s · ${bs.appName}` },
  description: bs.appDescription,
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="bs" className={geist.variable}>
      <body>{children}</body>
    </html>
  );
}
