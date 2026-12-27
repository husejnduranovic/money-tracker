import type { Metadata } from 'next';
import { WelcomePreview } from '@/features/design-preview/welcome-preview';

export const metadata: Metadata = { title: 'Prijedlog: prva dobrodošlica', robots: { index: false } };

export default function Page() {
  return <WelcomePreview />;
}
