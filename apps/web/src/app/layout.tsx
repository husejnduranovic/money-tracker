import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { bs } from '@/text/bs';
import '../theme.css';

// Red Hat Display, served by our own app. Only the letters of European languages, which is 34 KB. Its licence is
// beside it. "tabular-nums" makes all digits equally wide, so amounts stand under each other.
const redHat = localFont({ src: '../fonts/RedHatDisplay.woff2', weight: '300 900', variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: bs.appName, template: `%s · ${bs.appName}` },
  description: bs.appDescription,
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="bs" className={redHat.variable}>
      <body>{children}</body>
    </html>
  );
}
