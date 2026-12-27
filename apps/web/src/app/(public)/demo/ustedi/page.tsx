import type { Metadata } from 'next';
import { DemoSavings } from '@/features/demo/demo-savings';
import { bs, site } from '@/text/bs';

export const metadata: Metadata = { title: `${site.demo.title}: ${bs.savings.title}`, description: site.demo.description };

export default function Page() {
  return <DemoSavings />;
}
