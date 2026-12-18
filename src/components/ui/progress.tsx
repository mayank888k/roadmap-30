import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number | null;
  max?: number;
}

/** Lightweight accessible progress bar (role="progressbar"); replaces the Radix primitive on the first-load path. */
const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(({ className, value, max = 100, ...props }, ref) => {
  const bounded = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(bounded)}
      data-state={bounded === 100 ? 'complete' : 'loading'}
      className={cn('relative h-2 w-full overflow-hidden rounded-full bg-secondary', className)}
      {...props}
    >
      <div className="h-full w-full flex-1 rounded-full bg-primary transition-transform duration-500 ease-out dark:bg-[linear-gradient(90deg,#8FE9D6,#AF8EB1_55%,#E9A6F2)] dark:shadow-[0_0_10px_rgba(233,166,242,0.35)]" style={{ transform: `translateX(-${100 - bounded}%)` }} />
    </div>
  );
});
Progress.displayName = 'Progress';

export { Progress };
