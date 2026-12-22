'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface ExpandableSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  defaultExpanded?: boolean;
  tone?: 'light' | 'dark';
  className?: string;
}

export function ExpandableSearch({
  value,
  onChange,
  placeholder = 'Search...',
  defaultExpanded = false,
  tone = 'light',
  className = '',
}: ExpandableSearchProps) {
  const reducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(defaultExpanded || value.length > 0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (expanded) {
      const id = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [expanded]);

  const isDark = tone === 'dark';

  return (
    <div className={`relative flex items-center ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        {expanded ? (
          <motion.div
            key="search-input"
            initial={reducedMotion ? { opacity: 0 } : { width: 42, opacity: 0.7 }}
            animate={{ width: '100%', opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { width: 42, opacity: 0.6 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="relative flex w-full items-center"
          >
            <Search
              className={`pointer-events-none absolute left-3.5 h-4 w-4 ${
                isDark ? 'text-blue-200' : 'text-slate-400'
              }`}
            />
            <input
              ref={inputRef}
              type="search"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (value) {
                    onChange('');
                  } else if (!defaultExpanded) {
                    setExpanded(false);
                  }
                }
              }}
              placeholder={placeholder}
              aria-label={placeholder}
              className={`h-10 w-full rounded-full border pr-9 pl-10 text-xs font-medium transition focus:outline-none sm:text-sm ${
                isDark
                  ? 'border-white/25 bg-white/15 text-white placeholder:text-blue-200 focus:border-white focus:bg-white/20'
                  : 'border-slate-200/90 bg-[#F2F4F7] text-[#0F172A] placeholder:text-slate-400 focus:border-[#007AFF] focus:bg-white'
              }`}
            />
            {(value || !defaultExpanded) ? (
              <button
                type="button"
                aria-label={value ? 'Clear search' : 'Close search'}
                onClick={() => {
                  if (value) {
                    onChange('');
                    inputRef.current?.focus();
                  } else {
                    setExpanded(false);
                  }
                }}
                className={`absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-full transition ${
                  isDark
                    ? 'text-blue-100 hover:bg-white/20'
                    : 'text-slate-500 hover:bg-slate-200'
                }`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </motion.div>
        ) : (
          <motion.button
            key="search-trigger"
            type="button"
            aria-label={placeholder}
            onClick={() => setExpanded(true)}
            whileTap={reducedMotion ? undefined : { scale: 0.92 }}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition ${
              isDark
                ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                : 'border-slate-200/90 bg-[#F2F4F7] text-slate-700 hover:border-blue-300 hover:bg-white'
            }`}
          >
            <Search className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
