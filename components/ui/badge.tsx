import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-white/20 bg-zinc-900 text-zinc-200',
        secondary: 'border-violet-500/30 bg-violet-500/10 text-violet-200',
        outline: 'border-white/20 text-zinc-300',
        muted: 'border-white/15 bg-zinc-900 text-zinc-400',
        success: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200',
        warning: 'border-amber-400/30 bg-amber-500/10 text-amber-200'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
