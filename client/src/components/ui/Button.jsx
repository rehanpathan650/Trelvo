import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

const variants = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-hover shadow-xs',
  secondary: 'border border-line bg-surface text-ink hover:bg-sunken shadow-xs',
  ghost: 'text-ink hover:bg-sunken',
  subtle: 'bg-accent-soft text-accent hover:bg-accent/15',
  inverse: 'bg-ink text-paper hover:bg-ink/90',
  danger: 'bg-bad text-white hover:bg-bad/90 shadow-xs',
  success: 'bg-ok text-white hover:bg-ok/90 shadow-xs',
};

// Heights follow the 8px grid; md and up are at least 44px for touch.
const sizes = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
  icon: 'h-10 w-10',
};

const Button = forwardRef(function Button(
  {
    to,
    href,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled,
    className,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  const classes = cn(
    'relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-lg font-medium',
    'transition-colors duration-150 active:translate-y-px',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  );

  const content = (
    <>
      {loading && <Loader2 className="absolute h-4 w-4 animate-spin" aria-hidden />}
      <span className={cn('inline-flex items-center gap-[inherit]', loading && 'invisible')}>{children}</span>
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a ref={ref} href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }
  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {content}
    </button>
  );
});

export default Button;
