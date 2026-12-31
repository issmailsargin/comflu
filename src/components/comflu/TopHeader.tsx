import React from 'react';
import { motion } from 'motion/react';
import { Moon, RefreshCw, ShieldCheck, SlidersHorizontal, Sun } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useCurrency, useLocale } from '../../context/LocaleContext';
import { localizeCategory } from '../../i18n/translations';
import { CategoryFilter } from '../../types/commerce';
import { ComfluLogo } from './ComfluLogo';

interface TopHeaderProps {
  onOpenDocument?: (doc: 'privacy' | 'terms') => void;
}

const MOBILE_CATEGORY_IDS: CategoryFilter[] = ['All', 'Tech', 'Fashion', 'Gadgets', 'Beauty'];

export const TopHeader: React.FC<TopHeaderProps> = ({ onOpenDocument }) => {
  const {
    state,
    isSyncingFeed,
    syncFeed,
    toggleTheme,
    setActiveCategory,
    setActiveTab,
  } = useComflu();

  const { countryCode, language, setSettingsOpen, t } = useLocale();
  const { currencyMeta } = useCurrency();

  const isDark = state.theme === 'dark';

  return (
    <header className="relative z-30 shrink-0 border-b border-black/[0.07] bg-white/92 pt-[env(safe-area-inset-top)] transition-colors duration-250 dark:border-white/[0.08] dark:bg-[#070709]/90 md:hidden">
      <div className="flex h-12 items-center justify-between px-3.5">
        <button
          type="button"
          onClick={() => setActiveTab('reels')}
          className="flex items-center text-left transition-transform ease-comflu active:scale-[0.96]"
        >
          <ComfluLogo variant="horizontal" size="sm" withBadge />
        </button>

        <div className="flex items-center gap-1.5">
          {/* Compact Region / Currency Settings Trigger */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t('navSettings')}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#2563EB]/25 bg-[#2563EB]/10 px-2.5 font-mono text-[11px] font-bold text-[#2563EB] transition-all ease-comflu active:scale-[0.96] dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/20 dark:text-[#60A5FA]"
          >
            <SlidersHorizontal className="h-3 w-3 shrink-0" />
            <span>
              {countryCode} · {currencyMeta.symbol}
            </span>
          </button>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t('themeLight') : t('themeDark')}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F5F7] text-[#0B0B0F] transition-colors active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#111216] dark:text-white/90"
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
          </button>

          {onOpenDocument && (
            <button
              type="button"
              onClick={() => onOpenDocument('privacy')}
              aria-label={t('navPrivacy')}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] transition-colors hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#111216] dark:text-[#9CA3AF] dark:hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => void syncFeed()}
            disabled={isSyncingFeed}
            aria-label={t('navRefreshFeed')}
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
          {MOBILE_CATEGORY_IDS.map((catId) => {
            const active = state.activeCategory === catId;
            return (
              <button
                key={catId}
                type="button"
                onClick={() => setActiveCategory(catId)}
                className={`shrink-0 touch-manipulation rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
                  active
                    ? 'bg-[#0B0B0F] text-white dark:bg-white dark:text-[#070709]'
                    : 'border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] hover:text-[#0B0B0F] dark:border-white/[0.08] dark:bg-[#111216] dark:text-[#9CA3AF] dark:hover:text-white'
                }`}
              >
                {localizeCategory(language, catId, true)}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
