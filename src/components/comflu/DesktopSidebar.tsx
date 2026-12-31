import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Clapperboard,
  Compass,
  HelpCircle,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  ScanLine,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useCurrency, useLocale } from '../../context/LocaleContext';
import { localizeCategory } from '../../i18n/translations';
import { CategoryFilter } from '../../types/commerce';
import { ComfluLogo } from './ComfluLogo';

interface DesktopSidebarProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  onOpenDocument: (doc: 'privacy' | 'terms') => void;
}

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

const ACCORDION_CATEGORY_IDS: CategoryFilter[] = ['All', 'Tech', 'Fashion', 'Gadgets', 'Beauty'];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  expanded,
  onToggleExpanded,
  onOpenDocument,
}) => {
  const {
    state,
    bagCount,
    isSyncingFeed,
    syncFeed,
    toggleTheme,
    setActiveCategory,
    setActiveTab,
    setHowToUseOpen,
    openWaitlistModal,
  } = useComflu();

  const { countryCode, language, isRTL, settingsOpen, setSettingsOpen, t } = useLocale();
  const { currencyMeta } = useCurrency();

  const [discoverOpen, setDiscoverOpen] = useState(true);

  const isDark = state.theme === 'dark';
  const isFeedActive = state.activeTab === 'reels' && !state.howToUseOpen && !settingsOpen;
  const compactLocaleBadge = `${countryCode} · ${currencyMeta.symbol}`;

  return (
    <motion.aside
      aria-label={t('navDiscover')}
      dir={isRTL ? 'rtl' : 'ltr'}
      animate={{ width: expanded ? 252 : 76 }}
      transition={{ duration: 0.32, ease: SILKY_EASE }}
      className="fixed bottom-4 left-4 top-4 z-40 hidden flex-col justify-between overflow-hidden rounded-3xl border border-black/[0.08] bg-white/90 p-3 text-[#0B0B0F] shadow-[0_20px_50px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-colors duration-250 dark:border-white/[0.09] dark:bg-[#0F1014]/88 dark:text-white dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] md:flex"
    >
      {/* Top: Brand + Toggle */}
      <div className="space-y-3">
        <div
          className={`flex items-center ${
            expanded ? 'justify-between px-1.5' : 'flex-col gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('reels')}
            className="flex min-w-0 items-center text-left transition-transform ease-comflu active:scale-[0.96]"
          >
            <ComfluLogo
              variant={expanded ? 'horizontal' : 'mark'}
              size="md"
              withBadge
              subtitle={expanded ? t('brandTagline') : undefined}
            />
          </button>

          <button
            type="button"
            onClick={onToggleExpanded}
            aria-label={expanded ? t('sidebarCollapse') : t('sidebarExpand')}
            title={expanded ? t('sidebarCollapse') : t('sidebarExpand')}
            className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-black/[0.08] bg-black/[0.03] text-[#52525B] transition-all ease-comflu hover:border-black/20 hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#9CA3AF] dark:hover:border-white/20 dark:hover:text-white"
          >
            {expanded ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Stack */}
        <nav className="space-y-1.5 pt-2">
          {/* Discover + Animated Accordion */}
          <div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('reels');
                if (expanded) {
                  setDiscoverOpen((prev) => !prev);
                }
              }}
              title={t('navDiscover')}
              className={`group flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
                expanded ? 'justify-between' : 'justify-center'
              } ${
                isFeedActive
                  ? 'border border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB] dark:border-blue-500/35 dark:bg-[#2563EB]/20 dark:text-white dark:shadow-[0_0_20px_rgba(37,99,235,0.22)]'
                  : 'border border-transparent text-[#52525B] hover:bg-black/[0.04] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.05] dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Compass
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isFeedActive ? 'text-[#2563EB] dark:text-[#3B82F6]' : ''
                  }`}
                />
                {expanded && <span>{t('navDiscover')}</span>}
              </span>
              {expanded && (
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#52525B] transition-transform duration-300 ease-comflu dark:text-[#9CA3AF] ${
                    discoverOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            <AnimatePresence initial={false}>
              {expanded && discoverOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.26, ease: SILKY_EASE }}
                  className="overflow-hidden"
                >
                  <div className="mt-1 space-y-0.5 pl-4 pr-1 pt-0.5">
                    {ACCORDION_CATEGORY_IDS.map((catId) => {
                      const selected = isFeedActive && state.activeCategory === catId;
                      return (
                        <button
                          key={catId}
                          type="button"
                          onClick={() => {
                            setActiveTab('reels');
                            setActiveCategory(catId);
                          }}
                          className={`flex h-9 w-full items-center justify-between rounded-xl px-3 text-xs font-medium transition-all duration-200 ease-comflu active:scale-[0.97] ${
                            selected
                              ? 'bg-black/[0.06] font-semibold text-[#0B0B0F] dark:bg-white/[0.09] dark:text-white'
                              : 'text-[#52525B] hover:bg-black/[0.04] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.04] dark:hover:text-white'
                          }`}
                        >
                          <span>{localizeCategory(language, catId)}</span>
                          {selected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] shadow-[0_0_8px_#3B82F6] dark:bg-[#3B82F6]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Visual Scan */}
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            title={t('navVisualScan')}
            className={`flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'gap-3' : 'justify-center'
            } ${
              state.activeTab === 'camera'
                ? 'border border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB] dark:border-blue-500/35 dark:bg-[#2563EB]/20 dark:text-white'
                : 'border border-transparent text-[#52525B] hover:bg-black/[0.04] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.05] dark:hover:text-white'
            }`}
          >
            <ScanLine
              className={`h-[18px] w-[18px] shrink-0 ${
                state.activeTab === 'camera' ? 'text-[#2563EB] dark:text-[#3B82F6]' : ''
              }`}
            />
            {expanded && <span>{t('navScan')}</span>}
          </button>

          {/* Saved */}
          <button
            type="button"
            onClick={() => setActiveTab('bag')}
            title={t('navSaved')}
            className={`relative flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'justify-between' : 'justify-center'
            } ${
              state.activeTab === 'bag'
                ? 'border border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB] dark:border-blue-500/35 dark:bg-[#2563EB]/20 dark:text-white'
                : 'border border-transparent text-[#52525B] hover:bg-black/[0.04] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.05] dark:hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <ShoppingBag
                className={`h-[18px] w-[18px] shrink-0 ${
                  state.activeTab === 'bag' ? 'text-[#059669] dark:text-[#10B981]' : ''
                }`}
              />
              {expanded && <span>{t('navSaved')}</span>}
            </span>
            {bagCount > 0 && (
              <span
                className={`flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 font-mono text-[10px] font-bold tabular-nums text-white ${
                  expanded ? '' : 'absolute right-2 top-1.5 h-4 min-w-[16px] px-1 text-[9px]'
                }`}
              >
                {bagCount}
              </span>
            )}
          </button>

          {/* How It Works */}
          <button
            type="button"
            onClick={() => setHowToUseOpen(true, 'howto')}
            title={t('navHowToUse')}
            className={`flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'gap-3' : 'justify-center'
            } ${
              state.howToUseOpen
                ? 'border border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB] dark:border-blue-500/35 dark:bg-[#2563EB]/20 dark:text-white'
                : 'border border-transparent text-[#52525B] hover:bg-black/[0.04] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.05] dark:hover:text-white'
            }`}
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" />
            {expanded && <span className="truncate">{t('navHowToUse')}</span>}
          </button>

          {/* Creator Studio */}
          <button
            type="button"
            onClick={() => setActiveTab('post')}
            title={t('navCreatorStudio')}
            className={`flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'gap-3' : 'justify-center'
            } ${
              state.activeTab === 'post'
                ? 'border border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB] dark:border-blue-500/35 dark:bg-[#2563EB]/20 dark:text-white'
                : 'border border-transparent text-[#52525B] hover:bg-black/[0.04] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.05] dark:hover:text-white'
            }`}
          >
            <Clapperboard className="h-[18px] w-[18px] shrink-0" />
            {expanded && <span className="truncate">{t('navCreatorStudio')}</span>}
          </button>

          {/* Settings (Region · Language · Currency) */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title={`${t('navSettings')} (${compactLocaleBadge})`}
            className={`flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'justify-between' : 'justify-center'
            } ${
              settingsOpen
                ? 'border border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB] dark:border-blue-500/35 dark:bg-[#2563EB]/20 dark:text-white'
                : 'border border-transparent text-[#52525B] hover:bg-black/[0.04] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.05] dark:hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <SlidersHorizontal className="h-[18px] w-[18px] shrink-0" />
              {expanded && <span>{t('navSettings')}</span>}
            </span>
            {expanded && (
              <span className="shrink-0 rounded-lg border border-black/[0.08] bg-[#F5F5F7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0B0B0F] dark:border-white/[0.1] dark:bg-white/[0.07] dark:text-white/90">
                {compactLocaleBadge}
              </span>
            )}
          </button>
        </nav>
      </div>

      {/* Bottom: Theme Toggle + Sync + Early Access + Legal */}
      <div className="space-y-2 border-t border-black/[0.07] pt-3 dark:border-white/[0.08]">
        {/* Dark / Light Theme Switch */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? t('themeLight') : t('themeDark')}
          title={isDark ? t('themeDark') : t('themeLight')}
          className={`flex h-10 w-full touch-manipulation items-center rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-3 text-xs font-semibold text-[#0B0B0F] transition-all duration-250 ease-comflu hover:border-black/20 active:scale-[0.96] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white dark:hover:border-white/20 ${
            expanded ? 'justify-between' : 'justify-center'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <motion.span
              key={state.theme}
              initial={{ rotate: -45, scale: 0.7, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, ease: SILKY_EASE }}
              className="flex h-4 w-4 items-center justify-center"
            >
              {isDark ? (
                <Moon className="h-4 w-4 text-[#3B82F6]" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
            </motion.span>
            {expanded && <span>{isDark ? t('themeDark') : t('themeLight')}</span>}
          </span>

          {expanded && (
            <span
              className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-250 ${
                isDark ? 'bg-[#2563EB]' : 'bg-black/15'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-250 ease-comflu ${
                  isDark ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          )}
        </button>

        {/* Sync Feed */}
        <button
          type="button"
          onClick={() => void syncFeed()}
          disabled={isSyncingFeed}
          title={t('navRefreshFeed')}
          className={`flex h-10 w-full touch-manipulation items-center rounded-2xl border border-black/[0.08] bg-transparent px-3 text-xs font-semibold text-[#52525B] transition-all ease-comflu hover:border-black/20 hover:text-[#0B0B0F] active:scale-[0.96] disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#9CA3AF] dark:hover:border-white/20 dark:hover:text-white ${
            expanded ? 'gap-2.5' : 'justify-center'
          }`}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#3B82F6] ${
              isSyncingFeed ? 'animate-spin' : ''
            }`}
          />
          {expanded && (
            <span className="truncate">
              {isSyncingFeed ? t('navSyncing') : t('navRefreshFeed')}
            </span>
          )}
        </button>

        {/* Early Access CTA */}
        <button
          type="button"
          onClick={() => openWaitlistModal(t('navEarlyAccess'))}
          title={t('navEarlyAccess')}
          className={`btn-sheen flex h-12 w-full touch-manipulation items-center rounded-2xl border border-[#2563EB]/25 bg-[#2563EB]/10 px-2.5 text-left transition-all ease-comflu hover:border-[#2563EB]/45 hover:bg-[#2563EB]/15 active:scale-[0.96] dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/18 dark:hover:bg-[#2563EB]/25 ${
            expanded ? 'gap-2.5' : 'justify-center'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-[0_6px_16px_rgba(37,99,235,0.35)]">
            <Sparkles className="h-4 w-4" />
          </span>
          {expanded && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-[#0B0B0F] dark:text-white">
                {t('navEarlyAccess')}
              </p>
              <p className="truncate text-[10px] text-[#52525B] dark:text-[#9CA3AF]">
                {t('navEarlyAccessSub')}
              </p>
            </div>
          )}
        </button>

        {expanded && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1.5 pt-1 text-[10px] text-[#52525B] dark:text-[#9CA3AF]/75">
            <button
              type="button"
              onClick={() => setHowToUseOpen(true, 'about')}
              className="whitespace-nowrap transition-colors hover:text-[#0B0B0F] dark:hover:text-white"
            >
              {t('navAboutUs')}
            </button>
            <button
              type="button"
              onClick={() => onOpenDocument('privacy')}
              className="whitespace-nowrap transition-colors hover:text-[#0B0B0F] dark:hover:text-white"
            >
              {t('navPrivacy')}
            </button>
            <button
              type="button"
              onClick={() => onOpenDocument('terms')}
              className="whitespace-nowrap transition-colors hover:text-[#0B0B0F] dark:hover:text-white"
            >
              {t('navTerms')}
            </button>
          </div>
        )}
      </div>
    </motion.aside>
  );
};
