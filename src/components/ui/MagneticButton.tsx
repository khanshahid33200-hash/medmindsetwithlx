'use client';

import { type ReactNode, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface MagneticButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  strength?: number;
  disabled?: boolean;
  ariaLabel?: string;
}

export function MagneticButton({
  children,
  onClick,
  type = 'button',
  className = '',
  strength = 0.25,
  disabled = false,
  ariaLabel,
}: MagneticButtonProps) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function handleMouseMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (reducedMotion || disabled) return;
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({ x: Math.max(-10, Math.min(10, dx)), y: Math.max(-8, Math.min(8, dy)) });
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      animate={{ x: offset.x, y: offset.y }}
      whileHover={reducedMotion || disabled ? undefined : { scale: 1.03 }}
      whileTap={reducedMotion || disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 22 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}
