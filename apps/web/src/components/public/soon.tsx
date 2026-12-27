import { cn } from '@/lib/utils';
import { site } from '@/text/bs';

/** The mark on everything that doesn't work yet. */
export function Soon({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-6 shrink-0 items-center rounded-full border border-[#8a7a48] bg-[#2a2616] px-2.5 text-xs font-medium whitespace-nowrap text-[#e6d9ac]', className)}>{site.soon}</span>
  );
}
