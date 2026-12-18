import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:bg-primary/90 dark:bg-[linear-gradient(135deg,#F3C0FA,#AF8EB1_55%,#8FE9D6)] dark:text-[#170C17] dark:shadow-[0_0_16px_rgba(233,166,242,0.3)] dark:hover:brightness-110',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        outline:
          'border border-input bg-background hover:bg-accent hover:text-accent-foreground dark:border-[#8FE9D6]/45 dark:bg-[#8FE9D6]/5 dark:text-[#B9F4E8] dark:hover:bg-[#8FE9D6]/15 dark:hover:text-[#E9FFFB]',
        ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-[rgba(233,166,242,0.12)] dark:hover:text-[#FFF0CC]',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-lg px-6',
        icon: 'h-9 w-9',
        'icon-sm': 'h-8 w-8 rounded-md',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

type SlotChildProps = {
  className?: string;
  children?: React.ReactNode;
  ref?: React.Ref<unknown>;
};

/** Button with a tiny built-in `asChild` (merges props/className onto the single child element). */
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, children, ...props }, ref) => {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<SlotChildProps>;
    return React.cloneElement(child, {
      ...props,
      className: cn(classes, child.props.className),
      ref,
    });
  }
  return (
    <button className={classes} ref={ref} {...props}>
      {children}
    </button>
  );
});
Button.displayName = 'Button';

export { Button, buttonVariants };
