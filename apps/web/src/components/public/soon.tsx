import { cn } from '@/lib/utils';
import { site } from '@/text/bs';

/** The mark on everything that doesn't work yet. */
export function Soon({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-6 shrink-0 items-center rounded-full border border-note-line bg-note px-2.5 text-xs font-medium whitespace-nowrap text-note-text', className)}>{site.soon}</span>
  );
}
