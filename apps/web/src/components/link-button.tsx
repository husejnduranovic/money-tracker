import { cn } from 'cn';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { buttonVariants } from '@/components/ui/button';

/**
 * A link that looks like a button. "external" makes a normal link, for addresses outside
 * the pages of this app, such as the API.
 */
export function LinkButton({
  variant = 'default',
  external = false,
  className,
  ...props
}: ComponentProps<'a'> & { href: string; variant?: 'default' | 'outline'; external?: boolean }) {
  const classes = cn(buttonVariants({ variant }), className);
  return external ? <a {...props} className={classes} /> : <Link {...props} className={classes} />;
}
