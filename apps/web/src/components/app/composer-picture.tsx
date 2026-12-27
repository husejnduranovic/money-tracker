import { ArrowUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

/** The large field as it looks, without being a field: for pictures, and for the link on Početna of the demo. */
export function ComposerPicture({ children, filled = false, small = false, className }: { children: ReactNode; filled?: boolean; small?: boolean; className?: string }) {
  return (
    <span className={cn('well flex flex-col p-2 text-left', className)}>
      <span className={cn('px-3.5 pt-2.5 text-muted-foreground', small ? 'text-[0.8125rem]' : 'text-[0.9375rem]')}>{bs.add.text}</span>
      <span className={cn('block grow px-3.5 pt-1.5 pb-2 tracking-[-0.01em]', small ? 'min-h-10 text-[1.0625rem] leading-7' : 'min-h-12 text-xl leading-8 md:text-[1.375rem]', !filled && 'text-muted-foreground')}>{children}</span>
      <span className={cn('ml-auto grid place-items-center rounded-full', small ? 'size-10' : 'size-12', filled ? 'main-button bg-primary text-primary-foreground' : 'raised bg-(--raise) text-foreground/75')}>
        <ArrowUp className="size-5.5" strokeWidth={2.4} aria-hidden />
      </span>
    </span>
  );
}
