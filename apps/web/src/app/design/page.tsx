import type { Metadata } from 'next';
import { DesignHome } from '@/design-preview/home';

export const metadata: Metadata = { title: 'Prijedlog dizajna', robots: { index: false } };

export default function Page() {
  return <DesignHome />;
}
