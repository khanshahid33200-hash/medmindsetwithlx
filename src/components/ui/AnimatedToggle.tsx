'use client';

import { motion, useReducedMotion } from 'motion/react';

interface AnimatedToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  id?: string;
}

export function AnimatedToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
}: AnimatedToggleProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="flex items-center justify-between gap-3">
      {label ? (
        <div className="min-w-0">
          <label htmlFor={id} className="block cursor-pointer text-xs font-bold text-[#0F172A]">
            {label}
          </label>
          {description ? (
            <p className="text-[11px] text-slate-500">{description}</p>
          ) : null}
        </div>
      ) : null}

      <motion.button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        whileTap={reducedMotion || disabled ? undefined : { scaleX: 1.08, scaleY: 0.92 }}
        transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8] disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? 'bg-gradient-to-r from-[#0A2568] to-[#1A73E8]' : 'bg-slate-200'
        }`}
      >
        <motion.span
          layout
          transition={
            reducedMotion
              ? { duration: 0.1 }
              : { type: 'spring', stiffness: 580, damping: 30 }
          }
          className={`block h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgba(15,43,107,0.28)] ${
            checked ? 'ml-auto' : 'mr-auto'
          }`}
        />
      </motion.button>
    </div>
  );
}
