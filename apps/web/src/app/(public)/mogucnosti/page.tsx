import type { Metadata } from 'next';
import { FeaturesPage } from '@/features/public/features-page';
import { PublicShell } from '@/features/public/public-shell';
import { site } from '@/text/bs';

export const metadata: Metadata = { title: site.nav.features, description: site.features.description };

export default function Page() {
  return (
    <PublicShell>
      <FeaturesPage />
    </PublicShell>
  );
}
