import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import './Button.css';

export const buttonVariants = cva(
  'btn',
  {
    variants: {
      variant: {
        primary: 'btn--primary',
        'buy-cta': 'btn--buy-cta',
        secondary: 'btn--secondary',
        ghost: 'btn--ghost',
        'pill-tab': 'btn--pill-tab',
        'pill-tab-active': 'btn--pill-tab-active',
        destructive: 'btn--destructive',
        default: 'btn--primary',
        outline: 'btn--secondary',
        link: 'btn--ghost',
      },
      size: {
        default: 'btn--default',
        md: 'btn--default',
        sm: 'btn--sm',
        lg: 'btn--lg',
        icon: 'btn--icon',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
);

export type ButtonVariant =
  | 'primary'
  | 'buy-cta'
  | 'secondary'
  | 'ghost'
  | 'pill-tab'
  | 'pill-tab-active'
  | 'destructive'
  | 'default'
  | 'outline'
  | 'link';

export type ButtonSize = 'default' | 'md' | 'sm' | 'lg' | 'icon';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'default',
      fullWidth = false,
      loading = false,
      icon,
      iconPosition = 'left',
      className = '',
      disabled,
      asChild = false,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button';

    const classes = cn(
      buttonVariants({ variant, size }),
      fullWidth && 'btn--full-width',
      loading && 'btn--loading',
      className,
    );

    return (
      <Comp
        ref={ref}
        className={classes}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <span className="btn__spinner" />}
        {!loading && icon && iconPosition === 'left' && (
          <span className="btn__icon">{icon}</span>
        )}
        <span className="btn__content">{children}</span>
        {!loading && icon && iconPosition === 'right' && (
          <span className="btn__icon">{icon}</span>
        )}
      </Comp>
    );
  },
);

Button.displayName = 'Button';
export default Button;
