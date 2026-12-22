'use client';

import { type ReactNode } from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export type ProgressButtonState = 'idle' | 'loading' | 'success' | 'error';

interface ProgressButtonProps {
  state: ProgressButtonState;
  idleLabel: string;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  idleIcon?: ReactNode;
  type?: 'button' | 'submit' | 'reset';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

export function ProgressButton({
  state,
  idleLabel,
  loadingLabel = 'Processing...',
  successLabel = 'Done!',
  errorLabel = 'Try Again',
  idleIcon,
  type = 'button',
  onClick,
  disabled = false,
  className = '',
}: ProgressButtonProps) {
  const reducedMotion = useReducedMotion();
  const isBusy = state === 'loading';

  const bgCls =
    state === 'success'
      ? 'bg-emerald-600 text-white'
      : state === 'error'
        ? 'bg-rose-600 text-white'
        : 'bg-gradient-to-r from-[#0A2568] to-[#1A73E8] text-white';

  return (
    <motion.button
      type={type}
      disabled={disabled || isBusy}
      onClick={onClick}
      layout
      whileTap={reducedMotion || disabled || isBusy ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
      className={`inline-flex min-h-[40px] items-center justify-center gap-2 overflow-hidden rounded-full px-5 text-xs font-extrabold shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-75 ${bgCls} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {state === 'loading' ? (
          <motion.span
            key="loading"
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-2"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{loadingLabel}</span>
          </motion.span>
        ) : state === 'success' ? (
          <motion.span
            key="success"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-1.5"
          >
            <Check className="h-4 w-4" />
            <span>{successLabel}</span>
          </motion.span>
        ) : state === 'error' ? (
          <motion.span
            key="error"
            initial={reducedMotion ? false : { opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <AlertCircle className="h-3.5 w-3.5" />
            <span>{errorLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            {idleIcon}
            <span>{idleLabel}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
