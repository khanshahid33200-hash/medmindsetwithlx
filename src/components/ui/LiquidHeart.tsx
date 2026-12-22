'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface LiquidHeartProps {
  liked: boolean;
  onToggle: () => void;
  ariaLabel?: string;
  className?: string;
}

const BURST_ANGLES = [0, 60, 120, 180, 240, 300];

export function LiquidHeart({
  liked,
  onToggle,
  ariaLabel = 'Save to favorites',
  className = '',
}: LiquidHeartProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={liked}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      whileTap={reducedMotion ? undefined : { scale: 0.82 }}
      className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
        liked
          ? 'border-rose-200 bg-rose-50 text-rose-500'
          : 'border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:text-rose-400'
      } ${className}`}
    >
      <AnimatePresence>
        {liked && !reducedMotion ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            {BURST_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{
                    x: Math.cos(rad) * 14,
                    y: Math.sin(rad) * 14,
                    scale: 0,
                    opacity: 0,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500"
                />
              );
            })}
          </span>
        ) : null}
      </AnimatePresence>

      <motion.svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        animate={
          reducedMotion
            ? undefined
            : liked
              ? { scale: [1, 1.32, 0.94, 1] }
              : { scale: 1 }
        }
        transition={{ type: 'spring', stiffness: 450, damping: 18 }}
        aria-hidden="true"
      >
        <path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35Z"
          fill={liked ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </motion.svg>
    </motion.button>
  );
}
