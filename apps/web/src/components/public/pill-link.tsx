import type { ComponentProps } from 'react';
import { LinkButton } from '@/components/link-button';
import { cn } from '@/lib/utils';

/** The second button on a page: a dark pill with a thin edge, lit from below when pointed at. */
export function PillLink({ className, ...props }: ComponentProps<typeof LinkButton>) {
  return (
    <LinkButton
      variant="outline"
      {...props}
      className={cn('h-auto! min-h-13 max-w-full rounded-full py-2 text-center whitespace-normal border-sage/25 bg-[radial-gradient(60%_80%_at_50%_120%,--alpha(var(--mint)/28%),transparent)] px-6 text-base hover:border-mint/60 hover:bg-mint/10', className)}
    />
  );
}
