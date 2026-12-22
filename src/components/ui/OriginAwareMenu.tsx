'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface OriginMenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  active?: boolean;
  danger?: boolean;
  onSelect: () => void;
}

interface OriginAwareMenuProps {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  items: OriginMenuItem[];
  align?: 'left' | 'right';
  className?: string;
}

export function OriginAwareMenu({
  trigger,
  items,
  align = 'right',
  className = '',
}: OriginAwareMenuProps) {
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {trigger({ open, toggle: () => setOpen((p) => !p) })}

      <AnimatePresence>
        {open ? (
          <motion.div
            role="menu"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.86, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: -4 }}
            transition={{ type: 'spring', stiffness: 460, damping: 30 }}
            style={{ transformOrigin: align === 'right' ? 'top right' : 'top left' }}
            className={`absolute top-full z-50 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-2xl border border-blue-100 bg-white p-1.5 shadow-[0_18px_40px_-10px_rgba(15,43,107,0.22)] ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  item.danger
                    ? 'text-rose-700 hover:bg-rose-50'
                    : item.active
                      ? 'bg-blue-50 text-[#0A2568]'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.icon ? <span className="shrink-0">{item.icon}</span> : null}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
