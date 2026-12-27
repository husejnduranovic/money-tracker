import { cn } from '@/lib/utils';

const SIZES = { sm: 'size-9 text-[0.9375rem]', md: 'size-11 text-base', lg: 'size-16 text-2xl' };

/** The first letter of a name in a circle. The name always stands next to it. */
export function Avatar({ name, size = 'sm', className }: { name: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full bg-ink font-semibold text-light shadow-[inset_0_1px_0_rgb(255_255_255/22%)]', SIZES[size], className)}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
