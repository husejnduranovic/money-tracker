import type { ReactNode } from 'react';
import { site } from '@/text/bs';
import { Footer } from './footer';
import { Header } from './header';

/** The frame of every public page. */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="design min-h-dvh bg-background text-foreground antialiased">
      <a href="#sadrzaj" className="sr-only z-[60] rounded-full bg-primary px-5 py-3 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        {site.skip}
      </a>
      <Header />
      <main id="sadrzaj" className="relative overflow-x-clip">
        {children}
      </main>
      <Footer />
    </div>
  );
}
