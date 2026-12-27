import type { Metadata } from 'next';
import { HowPage } from '@/features/public/how-page';
import { PublicShell } from '@/features/public/public-shell';
import { site } from '@/text/bs';

export const metadata: Metadata = { title: site.nav.how, description: site.how.description };

export default function Page() {
  return (
    <PublicShell>
      <HowPage />
    </PublicShell>
  );
}
