import type { ReactNode } from 'react';
import { DemoProvider } from '@/features/demo/demo-provider';

/** The three pages share one list, so that an expense added on one shows on the others. */
export default function DemoLayout({ children }: { children: ReactNode }) {
  return <DemoProvider>{children}</DemoProvider>;
}
