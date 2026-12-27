import type { Metadata } from 'next';
import { DemoHome } from '@/features/demo/demo-home';
import { site } from '@/text/bs';

export const metadata: Metadata = { title: site.demo.title, description: site.demo.description };

export default function Page() {
  return <DemoHome />;
}
