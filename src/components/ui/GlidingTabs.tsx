'use client';

import { type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface GlidingTabItem<T extends string> {
  id: T;
  label: string;
  badge?: number | string;
  icon?: ReactNode;
}

interface GlidingTabsProps<T extends string> {
  tabs: GlidingTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutId?: string;
  className?: string;
}

export function GlidingTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  layoutId = 'gliding-tab-pill',
  className = '',
}: GlidingTabsProps<T>) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      className={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-slate-200/80 bg-[#F2F4F8] p-1 ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              active ? 'text-white' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                transition={
                  reducedMotion
                    ? { duration: 0.1 }
                    : { type: 'spring', stiffness: 450, damping: 32 }
                }
                className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-[#0A2568] to-[#1A73E8] shadow-xs"
              />
            ) : null}
            {tab.icon ? <span className="shrink-0">{tab.icon}</span> : null}
            <span>{tab.label}</span>
            {tab.badge !== undefined ? (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                }`}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
