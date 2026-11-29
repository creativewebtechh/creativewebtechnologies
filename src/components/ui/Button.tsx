import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'orange' | 'outline' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        'btn',
        {
          'btn-primary': variant === 'primary',
          'btn-orange': variant === 'orange',
          'btn-outline': variant === 'outline' || variant === 'secondary',
          'btn-ghost': variant === 'ghost',
        },
        {
          'px-5 py-2.5 text-xs': size === 'sm',
          'px-7 py-3 text-sm': size === 'md',
          'px-9 py-4 text-sm md:text-base': size === 'lg',
        },
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
