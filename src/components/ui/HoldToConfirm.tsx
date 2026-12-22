'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface HoldToConfirmProps {
  label: string;
  holdingLabel?: string;
  confirmedLabel?: string;
  durationMs?: number;
  onConfirm: () => void | Promise<void>;
  className?: string;
  disabled?: boolean;
}

export function HoldToConfirm({
  label,
  holdingLabel = 'Hold...',
  confirmedLabel = 'Confirmed',
  durationMs = 1100,
  onConfirm,
  className = '',
  disabled = false,
}: HoldToConfirmProps) {
  const reducedMotion = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const stopHold = useCallback((reset = true) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (reset) setProgress(0);
  }, []);

  useEffect(() => () => stopHold(false), [stopHold]);

  const startHold = useCallback(() => {
    if (disabled || confirmed) return;
    setHolding(true);
    startRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        stopHold(false);
        setConfirmed(true);
        void onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [confirmed, disabled, durationMs, onConfirm, stopHold]);

  const radius = 9;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  return (
    <motion.button
      type="button"
      disabled={disabled || confirmed}
      onPointerDown={startHold}
      onPointerUp={() => !confirmed && stopHold(true)}
      onPointerLeave={() => !confirmed && stopHold(true)}
      onPointerCancel={() => !confirmed && stopHold(true)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !holding && !confirmed) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !confirmed) {
          stopHold(true);
        }
      }}
      whileTap={reducedMotion || disabled ? undefined : { scale: 0.96 }}
      className={`relative inline-flex min-h-[40px] items-center justify-center gap-2 overflow-hidden rounded-full px-5 text-xs font-bold select-none transition ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-black/15 transition-none"
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
      <span className="relative z-10 flex items-center gap-2">
        {confirmed ? (
          <Check className="h-4 w-4" />
        ) : (
          <svg className="h-5 w-5 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
            <circle
              cx="12"
              cy="12"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.25"
              strokeWidth="2.5"
            />
            <circle
              cx="12"
              cy="12"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
            />
          </svg>
        )}
        <span>{confirmed ? confirmedLabel : holding ? holdingLabel : label}</span>
      </span>
    </motion.button>
  );
}
