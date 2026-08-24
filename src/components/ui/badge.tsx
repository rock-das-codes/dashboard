import * as React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'info' | 'warning';
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 dark:focus:ring-slate-300',
        {
          'border-transparent bg-slate-900 text-slate-50 dark:bg-slate-50 dark:text-slate-900':
            variant === 'default',
          'border-transparent bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100':
            variant === 'secondary',
          'border-transparent bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800':
            variant === 'destructive',
          'border-transparent bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800':
            variant === 'success',
          'border-transparent bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800':
            variant === 'info',
          'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800':
            variant === 'warning',
          'text-slate-950 border-slate-200 dark:text-slate-50 dark:border-slate-850':
            variant === 'outline',
        },
        className
      )}
      {...props}
    />
  );
}

export { Badge };
export type { BadgeProps as BadgePropsType };
