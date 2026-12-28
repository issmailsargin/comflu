import React from 'react';
import { motion } from 'motion/react';
import { Moon, RefreshCw, ScanLine, ShieldCheck, Sun } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { CategoryFilter } from '../../types/commerce';

interface TopHeaderProps {
  onOpenDocument?: (doc: 'privacy' | 'terms') => void;
}

const MOBILE_CATEGORIES: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'All', label: 'Tümü' },
  { id: 'Tech', label: 'Teknoloji' },
  { id: 'Fashion', label: 'Moda' },
  { id: 'Gadgets', label: 'Ev' },
  { id: 'Beauty', label: 'Güzellik' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({ onOpenDocument }) => {
  const {
    state,
    isSyncingFeed,
    syncFeed,
    toggleTheme,
    setActiveCategory,
    setActiveTab,
  } = useComflu();

  const isDark = state.theme === 'dark';

  return (
    <header className="relative z-30 shrink-0 border-b border-black/[0.07] bg-white/92 pt-[env(safe-area-inset-top)] transition-colors duration-250 dark:border-white/[0.08] dark:bg-[#070709]/90 md:hidden">
      <div className="flex h-12 items-center justify-between px-4">
        <button
          type="button"
          onClick={() => setActiveTab('reels')}
          className="flex items-center gap-2 text-left transition-transform ease-comflu active:scale-[0.96]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-black/[0.08] bg-[#F5F5F7] text-[#2563EB] dark:border-white/15 dark:bg-[#111216] dark:text-[#3B82F6]">
            <ScanLine className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-base font-bold tracking-[-0.03em] text-[#0B0B0F] dark:text-white">
            Comflu
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#F5F5F7] px-2.5 text-[11px] font-semibold text-[#0B0B0F] transition-colors active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#111216] dark:text-white/90"
          >
            <motion.span
              key={state.theme}
              initial={{ rotate: -45, scale: 0.7, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.24 }}
              className="flex items-center justify-center"
            >
              {isDark ? (
                <Moon className="h-3.5 w-3.5 text-[#3B82F6]" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              )}
            </motion.span>
            <span>{isDark ? 'Koyu' : 'Açık'}</span>
          </button>

          {onOpenDocument && (
            <button
              type="button"
              onClick={() => onOpenDocument('privacy')}
              aria-label="Gizlilik Politikası"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] transition-colors hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#111216] dark:text-[#9CA3AF] dark:hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => void syncFeed()}
            disabled={isSyncingFeed}
            aria-label="Akışı Yenile"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] transition-colors hover:text-[#0B0B0F] active:scale-[0.96] disabled:opacity-50 dark:border-white/[0.1] dark:bg-[#111216] dark:text-[#9CA3AF] dark:hover:text-white"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isSyncingFeed ? 'animate-spin text-[#2563EB] dark:text-[#3B82F6]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Slim Category Strip for Mobile */}
      {state.activeTab === 'reels' && (
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-3 pb-2">
          {MOBILE_CATEGORIES.map((cat) => {
            const active = state.activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 touch-manipulation rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
                  active
                    ? 'bg-[#0B0B0F] text-white dark:bg-white dark:text-[#070709]'
                    : 'border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] hover:text-[#0B0B0F] dark:border-white/[0.08] dark:bg-[#111216] dark:text-[#9CA3AF] dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
