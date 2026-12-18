import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role'> {
  checked?: boolean | 'indeterminate';
  onCheckedChange?: (checked: boolean) => void;
}

/**
 * Lightweight accessible checkbox (button with role="checkbox"). Replaces the
 * Radix primitive on the first-load path with the same DOM contract:
 * role="checkbox", aria-checked, data-state and a click/Enter/Space toggle.
 */
const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(({ className, checked = false, onCheckedChange, onClick, disabled, ...props }, ref) => {
  const isChecked = checked === true;
  return (
    <button
      ref={ref}
      type="button"
      role="checkbox"
      aria-checked={checked === 'indeterminate' ? 'mixed' : isChecked}
      data-state={checked === 'indeterminate' ? 'indeterminate' : isChecked ? 'checked' : 'unchecked'}
      disabled={disabled}
      className={cn(
        'peer inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border border-input bg-background/60 p-0 text-primary-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary dark:data-[state=checked]:border-[#E9A6F2] dark:data-[state=checked]:bg-[linear-gradient(135deg,#F3C0FA,#AF8EB1_60%,#8FE9D6)] dark:data-[state=checked]:text-[#170C17] dark:data-[state=checked]:shadow-[0_0_10px_rgba(233,166,242,0.42)]',
        className,
      )}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || disabled) return;
        onCheckedChange?.(!isChecked);
      }}
      {...props}
    >
      {isChecked ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> : null}
    </button>
  );
});
Checkbox.displayName = 'Checkbox';

export { Checkbox };
