import { Link, type LinkProps } from 'react-router-dom';
import clsx from 'clsx';
import type { ReactNode } from 'react';

interface ButtonLinkProps extends LinkProps {
  variant?: 'primary' | 'orange' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={clsx(
        'btn',
        {
          'btn-primary': variant === 'primary',
          'btn-orange': variant === 'orange',
          'btn-outline': variant === 'outline',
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
    </Link>
  );
}
