import type { Metadata } from 'next';
import { LegalPage } from '@/features/public/legal-page';
import { PublicShell } from '@/features/public/public-shell';
import { legal } from '@/text/bs';

export const metadata: Metadata = { title: legal.privacy.title, description: legal.privacy.description };

export default function Page() {
  return (
    <PublicShell>
      <LegalPage content={legal.privacy} />
    </PublicShell>
  );
}
