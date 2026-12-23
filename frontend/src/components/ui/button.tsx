'use client';

import { forwardRef, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'ref' | 'children'> {
  /** chunky = globals.css-ийн .btn-chunky (дарахад доош суудаг, тоглоомжуулсан) */
  variant?: 'primary' | 'secondary' | 'ghost' | 'chunky' | 'chunky-ghost';
  isLoading?: boolean;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', isLoading, children, disabled, ...props }, ref) => {
    if (variant === 'chunky' || variant === 'chunky-ghost') {
      // Суурь class-ууд (font-medium, rounded-xl, whileTap scale) chunky эффектийг дарахаас сэргийлж тусад нь
      return (
        <motion.button
          ref={ref}
          disabled={disabled || isLoading} aria-busy={isLoading}
          className={cn(
            variant === 'chunky' ? 'btn-chunky' : 'btn-chunky-ghost',
            'disabled:cursor-not-allowed disabled:opacity-60',
            className,
          )}
          {...props}
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          {children}
        </motion.button>
      );
    }
    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: 0.98 }}
        disabled={disabled || isLoading} aria-busy={isLoading}
        className={cn(
          'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60',
          variant === 'primary' &&
            'bg-brand font-bold text-ink-950 hover:bg-brand-hover',
          variant === 'secondary' &&
            'border border-ink-500 bg-ink-800 text-mist-100 hover:border-brand/40 hover:bg-ink-700 hover:text-mist-50',
          variant === 'ghost' && 'text-mist-300 hover:bg-ink-800 hover:text-mist-50',
          className,
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </motion.button>
    );
  },
);
Button.displayName = 'Button';
