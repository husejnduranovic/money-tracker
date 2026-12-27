import { cn } from '@/lib/utils';

/** Our symbol: a soft letter M drawn with one line. The same drawing is in src/app/icon.svg. */
export function Symbol({ className, tile = true }: { className?: string; tile?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('shrink-0', className)}>
      {tile && (
        <>
          <defs>
            <linearGradient id="symbol" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="var(--pale)" />
              <stop offset="1" stopColor="#57c98c" />
            </linearGradient>
          </defs>
          <rect width="32" height="32" rx="10" fill="url(#symbol)" />
        </>
      )}
      <path d="M8.6 22.4V12.1c0-1.7 2.1-2.4 3.1-1.1L16 16.6l4.3-5.6c1-1.3 3.1-.6 3.1 1.1v10.3" fill="none" stroke={tile ? 'var(--ink)' : 'currentColor'} strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
