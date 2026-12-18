// src/components/ui/icon-button.tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { cva } from 'class-variance-authority';

const iconButtonVariants = cva(
  'flex items-center justify-center rounded-full border border-input text-input',
  {
    variants: {
      variant: {
        default: 'hover:bg-input hover:text-input',
        ghost: 'hover:bg-input/5 hover:text-input/80',
        destructive: 'hover:bg-destructive/50 hover:text-destructive-foreground',
      },
      size: {
        sm: 'h-6 w-6',
        md: 'h-8 w-8',
        lg: 'h-10 w-10',
        icon: 'h-6 w-6',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  ariaLabel?: string;
}

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(({
  ariaLabel = 'Button',
  variant: variantProps,
  size: sizeProps,
  className,
  ...props
}, ref) => {
  return (
    <button
      type="button"
      ref={ref}
      className={cn(
        iconButtonVariants({ variant: variantProps, size: sizeProps }),
        className,
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-input'
      )}
      {...props}
    >
      <svg
        className={cn('h-5 w-5', sizeProps === 'icon' ? 'h-6 w-6' : '')}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        {ariaLabel === 'Menu' && (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        )}
        {ariaLabel === 'Close' && (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        )}
        {ariaLabel === 'Share' && (
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        )}
      </svg>
    </button>
  );
});
IconButton.displayName = 'IconButton';

export { IconButton, iconButtonVariants };