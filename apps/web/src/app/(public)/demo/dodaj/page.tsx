import type { Metadata } from 'next';
import { DemoAdd } from '@/features/demo/demo-add';
import { bs, site } from '@/text/bs';

export const metadata: Metadata = { title: `${site.demo.title}: ${bs.expenses.addTitle}`, description: site.demo.description };

export default function Page() {
  return <DemoAdd />;
}
