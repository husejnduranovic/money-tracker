import type { Metadata } from 'next';
import { ContactPage } from '@/features/public/contact-page';
import { PublicShell } from '@/features/public/public-shell';
import { site } from '@/text/bs';

export const metadata: Metadata = { title: site.nav.contact, description: site.contact.description };

export default function Page() {
  return (
    <PublicShell>
      <ContactPage />
    </PublicShell>
  );
}
