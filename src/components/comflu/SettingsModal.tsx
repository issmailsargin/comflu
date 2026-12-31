import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Coins,
  Globe,
  Languages,
  LocateFixed,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { COUNTRIES, useCurrency, useLocale } from '../../context/LocaleContext';
import {
  SUPPORTED_CURRENCIES,
  formatExchangeRateBadge,
} from '../../services/currencyService';
import { SUPPORTED_LANGUAGES } from '../../i18n/translations';

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

export const SettingsModal: React.FC = () => {
  const { state, toggleTheme } = useComflu();
  const {
    countryCode,
    country,
    language,
    isRTL,
    isManualOverride,
    isDetecting,
    settingsOpen,
    setSettingsOpen,
    setCountry,
    setLanguage,
    autoDetectLocale,
    t,
  } = useLocale();
  const { currency, rates, ratesSource, setCurrency, rateBadgeText } = useCurrency();

  const [countryQuery, setCountryQuery] = useState('');

  useEffect(() => {
    if (!settingsOpen) {
      setCountryQuery('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, setSettingsOpen]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nativeName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [countryQuery]);

  if (typeof document === 'undefined') return null;

  const isDark = state.theme === 'dark';

  return createPortal(
    <AnimatePresence>
      {settingsOpen && (
        <motion.div
          key="comflu-settings-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: SILKY_EASE }}
          role="dialog"
          aria-modal="true"
          aria-label={t('settingsTitle')}
          className="fixed inset-0 z-[9999] flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          {/* Scrim without backdrop-filter over active video/iframe for iPadOS Safari stability */}
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSettingsOpen(false)}
          />

          <motion.div
            dir={isRTL ? 'rtl' : 'ltr'}
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.3, ease: SILKY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-black/[0.08] bg-white text-[#0B0B0F] shadow-[0_28px_80px_rgba(15,23,42,0.22)] transition-colors duration-250 dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_32px_96px_rgba(0,0,0,0.8)] sm:rounded-[28px]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/[0.07] px-5 py-4 dark:border-white/[0.08] sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB]/12 text-lg text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
                  {country.flag}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-display text-base font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
                      {t('settingsTitle')}
                    </h2>
                    <span className="shrink-0 rounded-md border border-black/[0.08] bg-[#F5F5F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#52525B] dark:border-white/[0.09] dark:bg-white/[0.05] dark:text-[#9CA3AF]">
                      {isManualOverride ? t('settingsManualBadge') : t('settingsAutoBadge')}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                    {t('settingsSubtitle')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label={t('closeLabel')}
                className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.04] text-[#52525B] transition-all ease-comflu hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.09] dark:bg-white/[0.05] dark:text-[#9CA3AF] dark:hover:bg-white/[0.12] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Settings Body */}
            <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
              {/* Section 1: Country / Region + Auto-Detect Reset */}
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.03, ease: SILKY_EASE }}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                    <h3 className="text-xs font-bold tracking-wide text-[#0B0B0F] uppercase dark:text-white">
                      {t('settingsCountryTitle')}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => void autoDetectLocale(true)}
                    disabled={isDetecting}
                    className="inline-flex h-8 touch-manipulation items-center gap-1.5 rounded-full border border-[#2563EB]/25 bg-[#2563EB]/10 px-3 text-[11px] font-semibold text-[#2563EB] transition-all ease-comflu hover:bg-[#2563EB]/18 active:scale-[0.96] disabled:opacity-60 dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/18 dark:text-[#60A5FA] dark:hover:bg-[#2563EB]/28"
                  >
                    <LocateFixed className={`h-3.5 w-3.5 ${isDetecting ? 'animate-spin' : ''}`} />
                    <span>
                      {isDetecting ? t('settingsAutoDetecting') : t('settingsAutoDetect')}
                    </span>
                  </button>
                </div>

                {/* Search Box */}
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A] dark:text-[#9CA3AF]" />
                  <input
                    type="text"
                    value={countryQuery}
                    onChange={(e) => setCountryQuery(e.target.value)}
                    placeholder={t('settingsCountrySearch')}
                    className="h-10 w-full rounded-xl border border-black/[0.09] bg-[#F5F5F7] pl-9 pr-3 text-xs text-[#0B0B0F] placeholder:text-[#71717A] outline-none transition-colors focus:border-[#2563EB] focus:bg-white dark:border-white/[0.1] dark:bg-[#0B0C10] dark:text-white dark:placeholder:text-white/35 dark:focus:border-[#3B82F6]"
                  />
                </div>

                {/* Country Pill Grid */}
                <div className="grid max-h-40 grid-cols-2 gap-2 overflow-y-auto overscroll-contain pr-0.5 sm:grid-cols-3">
                  {filteredCountries.map((item) => {
                    const active = item.code === countryCode;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setCountry(item.code, true)}
                        className={`relative flex min-h-[44px] touch-manipulation items-center gap-2 rounded-2xl border px-3 py-2 text-left transition-all duration-200 ease-comflu active:scale-[0.96] ${
                          active
                            ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#0B0B0F] shadow-xs dark:border-[#3B82F6] dark:bg-[#2563EB]/20 dark:text-white'
                            : 'border-black/[0.07] bg-[#F8F9FB] text-[#52525B] hover:border-black/15 hover:text-[#0B0B0F] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#9CA3AF] dark:hover:border-white/18 dark:hover:text-white'
                        }`}
                      >
                        <span className="shrink-0 text-base leading-none">{item.flag}</span>
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                          {item.nativeName}
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.section>

              {/* Section 2: Currency Exchange with Sliding Highlight & Live Rate */}
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.065, ease: SILKY_EASE }}
                className="space-y-3 border-t border-black/[0.07] pt-5 dark:border-white/[0.08]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Coins className="h-4 w-4 text-[#059669] dark:text-[#10B981]" />
                    <h3 className="text-xs font-bold tracking-wide text-[#0B0B0F] uppercase dark:text-white">
                      {t('settingsCurrencyTitle')}
                    </h3>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#059669]/25 bg-[#059669]/10 px-2.5 py-1 font-mono text-[10.5px] font-semibold tabular-nums text-[#059669] dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-[#10B981]">
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span>{rateBadgeText}</span>
                    <span className="opacity-65">
                      · {ratesSource === 'live' ? t('settingsLiveRate') : t('settingsFallbackRate')}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {SUPPORTED_CURRENCIES.map((curr) => {
                    const active = currency === curr.code;
                    const rateText = formatExchangeRateBadge(curr.code, rates);
                    return (
                      <button
                        key={curr.code}
                        type="button"
                        onClick={() => setCurrency(curr.code)}
                        className={`relative flex min-h-[54px] touch-manipulation flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition-colors duration-200 active:scale-[0.96] ${
                          active
                            ? 'border-[#059669]/50 text-[#0B0B0F] dark:border-[#10B981]/50 dark:text-white'
                            : 'border-black/[0.07] bg-[#F8F9FB] text-[#52525B] hover:border-black/15 hover:text-[#0B0B0F] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#9CA3AF] dark:hover:border-white/18 dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.div
                            layoutId="comflu-settings-currency-active"
                            transition={{ duration: 0.28, ease: SILKY_EASE }}
                            className="absolute inset-0 bg-[#059669]/[0.09] dark:bg-[#10B981]/[0.14]"
                          />
                        )}

                        <div className="relative z-10 flex w-full items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-[#0B0B0F] dark:text-white">
                            {curr.symbol} {curr.code}
                          </span>
                          {active && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#070709]">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>

                        <span className="relative z-10 mt-1 truncate font-mono text-[10px] font-medium tabular-nums text-[#52525B] dark:text-[#9CA3AF]">
                          {rateText}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.section>

              {/* Section 3: App Language (5 Native Languages) */}
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.1, ease: SILKY_EASE }}
                className="space-y-3 border-t border-black/[0.07] pt-5 dark:border-white/[0.08]"
              >
                <div className="flex items-center gap-2">
                  <Languages className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                  <h3 className="text-xs font-bold tracking-wide text-[#0B0B0F] uppercase dark:text-white">
                    {t('settingsLanguageTitle')}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const active = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setLanguage(lang.code)}
                        className={`relative flex min-h-[44px] touch-manipulation items-center justify-center overflow-hidden rounded-2xl border px-3 py-2 text-xs font-semibold transition-colors duration-200 active:scale-[0.96] ${
                          active
                            ? 'border-[#0B1226] text-white dark:border-white dark:text-[#070709]'
                            : 'border-black/[0.08] bg-[#F8F9FB] text-[#52525B] hover:border-black/15 hover:text-[#0B0B0F] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#9CA3AF] dark:hover:border-white/18 dark:hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.div
                            layoutId="comflu-settings-lang-active"
                            transition={{ duration: 0.28, ease: SILKY_EASE }}
                            className="absolute inset-0 bg-[#0B1226] dark:bg-white"
                          />
                        )}
                        <span className="relative z-10 whitespace-nowrap">{lang.nativeName}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.section>

              {/* Section 4: Appearance (Animated Light / Dark Segmented Switch) */}
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.135, ease: SILKY_EASE }}
                className="space-y-3 border-t border-black/[0.07] pt-5 dark:border-white/[0.08]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {isDark ? (
                      <Moon className="h-4 w-4 text-[#3B82F6]" />
                    ) : (
                      <Sun className="h-4 w-4 text-amber-500" />
                    )}
                    <h3 className="text-xs font-bold tracking-wide text-[#0B0B0F] uppercase dark:text-white">
                      {t('settingsAppearanceTitle')}
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-1 rounded-2xl border border-black/[0.07] bg-[#F5F5F7] p-1 dark:border-white/[0.08] dark:bg-[#070709]">
                    <button
                      type="button"
                      onClick={() => {
                        if (isDark) toggleTheme();
                      }}
                      className={`relative flex h-9 min-w-[96px] touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors active:scale-[0.96] ${
                        !isDark
                          ? 'text-[#0B0B0F]'
                          : 'text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {!isDark && (
                        <motion.div
                          layoutId="comflu-settings-theme-pill"
                          transition={{ duration: 0.26, ease: SILKY_EASE }}
                          className="absolute inset-0 rounded-xl bg-white shadow-xs"
                        />
                      )}
                      <Sun className="relative z-10 h-3.5 w-3.5 text-amber-500" />
                      <span className="relative z-10">{t('themeLightShort')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isDark) toggleTheme();
                      }}
                      className={`relative flex h-9 min-w-[96px] touch-manipulation items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors active:scale-[0.96] ${
                        isDark
                          ? 'text-white'
                          : 'text-[#52525B] hover:text-[#0B0B0F]'
                      }`}
                    >
                      {isDark && (
                        <motion.div
                          layoutId="comflu-settings-theme-pill"
                          transition={{ duration: 0.26, ease: SILKY_EASE }}
                          className="absolute inset-0 rounded-xl bg-[#2563EB] shadow-sm"
                        />
                      )}
                      <Moon className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">{t('themeDarkShort')}</span>
                    </button>
                  </div>
                </div>
              </motion.section>
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-black/[0.07] bg-white px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-white/[0.08] dark:bg-[#111216] sm:px-6">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="btn-sheen flex h-11 w-full touch-manipulation items-center justify-center rounded-2xl bg-[#0B1226] text-sm font-semibold text-white transition-all duration-200 ease-comflu hover:bg-[#2563EB] active:scale-[0.97] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
              >
                {t('settingsDone')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
