import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Globe, SlidersHorizontal, X } from 'lucide-react';
import {
  CURRENCY_META_MAP,
  ExchangeRatesMap,
  FALLBACK_EXCHANGE_RATES,
  FormatPriceOptions,
  SupportedCurrency,
  convertFromUSD,
  fetchLiveExchangeRates,
  formatConvertedPrice,
  formatExchangeRateBadge,
  readCachedExchangeRates,
} from '../services/currencyService';
import {
  LANGUAGE_META_MAP,
  SupportedLanguage,
  TranslationKey,
  translate,
} from '../i18n/translations';

export interface CountryOption {
  code: string;
  flag: string;
  name: string;
  nativeName: string;
  defaultLanguage: SupportedLanguage;
  defaultCurrency: SupportedCurrency;
}

export const COUNTRIES: CountryOption[] = [
  {
    code: 'TR',
    flag: '🇹🇷',
    name: 'Turkey',
    nativeName: 'Türkiye',
    defaultLanguage: 'tr',
    defaultCurrency: 'TRY',
  },
  {
    code: 'US',
    flag: '🇺🇸',
    name: 'United States',
    nativeName: 'United States',
    defaultLanguage: 'en',
    defaultCurrency: 'USD',
  },
  {
    code: 'SA',
    flag: '🇸🇦',
    name: 'Saudi Arabia',
    nativeName: 'السعودية',
    defaultLanguage: 'ar',
    defaultCurrency: 'SAR',
  },
  {
    code: 'AE',
    flag: '🇦🇪',
    name: 'United Arab Emirates',
    nativeName: 'الإمارات',
    defaultLanguage: 'ar',
    defaultCurrency: 'AED',
  },
  {
    code: 'GB',
    flag: '🇬🇧',
    name: 'United Kingdom',
    nativeName: 'United Kingdom',
    defaultLanguage: 'en',
    defaultCurrency: 'GBP',
  },
  {
    code: 'DE',
    flag: '🇩🇪',
    name: 'Germany',
    nativeName: 'Deutschland',
    defaultLanguage: 'de',
    defaultCurrency: 'EUR',
  },
  {
    code: 'FR',
    flag: '🇫🇷',
    name: 'France',
    nativeName: 'France',
    defaultLanguage: 'fr',
    defaultCurrency: 'EUR',
  },
  {
    code: 'CA',
    flag: '🇨🇦',
    name: 'Canada',
    nativeName: 'Canada',
    defaultLanguage: 'en',
    defaultCurrency: 'CAD',
  },
  {
    code: 'NL',
    flag: '🇳🇱',
    name: 'Netherlands',
    nativeName: 'Nederland',
    defaultLanguage: 'en',
    defaultCurrency: 'EUR',
  },
  {
    code: 'AT',
    flag: '🇦🇹',
    name: 'Austria',
    nativeName: 'Österreich',
    defaultLanguage: 'de',
    defaultCurrency: 'EUR',
  },
  {
    code: 'CH',
    flag: '🇨🇭',
    name: 'Switzerland',
    nativeName: 'Schweiz',
    defaultLanguage: 'de',
    defaultCurrency: 'EUR',
  },
  {
    code: 'BE',
    flag: '🇧🇪',
    name: 'Belgium',
    nativeName: 'Belgique',
    defaultLanguage: 'fr',
    defaultCurrency: 'EUR',
  },
  {
    code: 'QA',
    flag: '🇶🇦',
    name: 'Qatar',
    nativeName: 'قطر',
    defaultLanguage: 'ar',
    defaultCurrency: 'SAR',
  },
  {
    code: 'KW',
    flag: '🇰🇼',
    name: 'Kuwait',
    nativeName: 'الكويت',
    defaultLanguage: 'ar',
    defaultCurrency: 'SAR',
  },
  {
    code: 'IT',
    flag: '🇮🇹',
    name: 'Italy',
    nativeName: 'Italia',
    defaultLanguage: 'en',
    defaultCurrency: 'EUR',
  },
  {
    code: 'ES',
    flag: '🇪🇸',
    name: 'Spain',
    nativeName: 'España',
    defaultLanguage: 'en',
    defaultCurrency: 'EUR',
  },
];

const COUNTRY_BY_CODE = COUNTRIES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<string, CountryOption>
);

const LOCALE_PREFS_KEY = 'comflu_locale_prefs_v1';
const GEO_TOAST_SHOWN_SESSION_KEY = 'comflu_geo_toast_shown_v1';
const GEO_API_URL = 'https://get.geojs.io/v1/ip/country.json';

interface StoredLocalePrefs {
  countryCode: string;
  language: SupportedLanguage;
  currency: SupportedCurrency;
  isManualOverride: boolean;
}

function getBrowserLanguagePrefix(): string {
  if (typeof navigator === 'undefined') return '';
  return (navigator.language || '').toLowerCase().split('-')[0] || '';
}

function resolveCountryPreset(
  rawCountryCode?: string | null
): { countryCode: string; language: SupportedLanguage; currency: SupportedCurrency } {
  const code = (rawCountryCode || '').toUpperCase().trim();
  const browserLang = getBrowserLanguagePrefix();

  if (code === 'TR') {
    return { countryCode: 'TR', language: 'tr', currency: 'TRY' };
  }
  if (code === 'US') {
    return { countryCode: 'US', language: 'en', currency: 'USD' };
  }
  if (code === 'SA') {
    return { countryCode: 'SA', language: 'ar', currency: 'SAR' };
  }
  if (code === 'AE') {
    return {
      countryCode: 'AE',
      language: browserLang === 'en' ? 'en' : 'ar',
      currency: 'AED',
    };
  }
  if (code === 'GB' || code === 'UK') {
    return { countryCode: 'GB', language: 'en', currency: 'GBP' };
  }
  if (code === 'DE' || code === 'AT' || code === 'CH') {
    return { countryCode: COUNTRY_BY_CODE[code] ? code : 'DE', language: 'de', currency: 'EUR' };
  }
  if (code === 'FR' || code === 'BE') {
    return { countryCode: COUNTRY_BY_CODE[code] ? code : 'FR', language: 'fr', currency: 'EUR' };
  }
  if (code === 'CA') {
    return {
      countryCode: 'CA',
      language: browserLang === 'fr' ? 'fr' : 'en',
      currency: 'CAD',
    };
  }

  const matched = COUNTRY_BY_CODE[code];
  if (matched) {
    return {
      countryCode: matched.code,
      language: matched.defaultLanguage,
      currency: matched.defaultCurrency,
    };
  }

  return { countryCode: 'US', language: 'en', currency: 'USD' };
}

function detectFromTimezoneAndBrowser(): {
  countryCode: string;
  language: SupportedLanguage;
  currency: SupportedCurrency;
} {
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    tz = '';
  }
  const browserLang = getBrowserLanguagePrefix();

  if (tz === 'Europe/Istanbul' || tz === 'Asia/Istanbul' || browserLang === 'tr') {
    return resolveCountryPreset('TR');
  }
  if (tz === 'Asia/Riyadh') return resolveCountryPreset('SA');
  if (tz === 'Asia/Dubai') return resolveCountryPreset('AE');
  if (tz === 'Europe/London') return resolveCountryPreset('GB');
  if (tz === 'Europe/Berlin' || tz === 'Europe/Vienna' || tz === 'Europe/Zurich') {
    return resolveCountryPreset('DE');
  }
  if (tz === 'Europe/Paris' || tz === 'Europe/Brussels') {
    return resolveCountryPreset('FR');
  }
  if (tz === 'America/Toronto' || tz === 'America/Vancouver' || tz === 'America/Montreal') {
    return resolveCountryPreset('CA');
  }
  if (tz.startsWith('America/')) return resolveCountryPreset('US');

  if (browserLang === 'ar') return resolveCountryPreset('SA');
  if (browserLang === 'de') return resolveCountryPreset('DE');
  if (browserLang === 'fr') return resolveCountryPreset('FR');

  return resolveCountryPreset('US');
}

function readStoredLocalePrefs(): StoredLocalePrefs | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCALE_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLocalePrefs>;
    if (
      typeof parsed?.countryCode === 'string' &&
      parsed.language &&
      LANGUAGE_META_MAP[parsed.language] &&
      parsed.currency &&
      CURRENCY_META_MAP[parsed.currency]
    ) {
      return {
        countryCode: COUNTRY_BY_CODE[parsed.countryCode] ? parsed.countryCode : 'US',
        language: parsed.language,
        currency: parsed.currency,
        isManualOverride: Boolean(parsed.isManualOverride),
      };
    }
  } catch {
    // Ignore invalid storage
  }
  return null;
}

function writeStoredLocalePrefs(prefs: StoredLocalePrefs) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCALE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

interface LocaleContextValue {
  countryCode: string;
  country: CountryOption;
  language: SupportedLanguage;
  currency: SupportedCurrency;
  isRTL: boolean;
  isManualOverride: boolean;
  isDetecting: boolean;
  rates: ExchangeRatesMap;
  ratesSource: 'live' | 'fallback';
  ratesUpdatedAt: number;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  setCountry: (countryCode: string, syncLocaleAndCurrency?: boolean) => void;
  setLanguage: (language: SupportedLanguage) => void;
  setCurrency: (currency: SupportedCurrency) => void;
  autoDetectLocale: (showNotification?: boolean) => Promise<void>;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  convertPrice: (usdAmount: number) => number;
  formatPrice: (usdAmount: number, options?: FormatPriceOptions) => string;
  rateBadgeText: string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialStored = useMemo(() => readStoredLocalePrefs(), []);
  const initialFallback = useMemo(() => detectFromTimezoneAndBrowser(), []);

  const [countryCode, setCountryCodeState] = useState<string>(
    initialStored?.countryCode ?? initialFallback.countryCode
  );
  const [language, setLanguageState] = useState<SupportedLanguage>(
    initialStored?.language ?? initialFallback.language
  );
  const [currency, setCurrencyState] = useState<SupportedCurrency>(
    initialStored?.currency ?? initialFallback.currency
  );
  const [isManualOverride, setIsManualOverride] = useState<boolean>(
    initialStored?.isManualOverride ?? false
  );
  const [isDetecting, setIsDetecting] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const cachedFx = useMemo(() => readCachedExchangeRates(), []);
  const [rates, setRates] = useState<ExchangeRatesMap>(
    cachedFx?.rates ?? FALLBACK_EXCHANGE_RATES
  );
  const [ratesSource, setRatesSource] = useState<'live' | 'fallback'>(
    cachedFx?.source ?? 'fallback'
  );
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<number>(cachedFx?.updatedAt ?? Date.now());

  // Sleek auto-dismissing top glass detection toast
  const [geoToastVisible, setGeoToastVisible] = useState<boolean>(false);
  const geoToastTimerRef = useRef<number | null>(null);

  const triggerGeoToast = useCallback(() => {
    setGeoToastVisible(true);
    if (geoToastTimerRef.current) {
      window.clearTimeout(geoToastTimerRef.current);
    }
    geoToastTimerRef.current = window.setTimeout(() => {
      setGeoToastVisible(false);
    }, 5200);
  }, []);

  useEffect(() => {
    return () => {
      if (geoToastTimerRef.current) {
        window.clearTimeout(geoToastTimerRef.current);
      }
    };
  }, []);

  // Sync HTML lang attribute cleanly (never forcing root dir=rtl so 9:16 Reels video stays rock-solid)
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  // Fetch live exchange rates on mount (with 6-hour localStorage cache)
  useEffect(() => {
    let cancelled = false;
    void fetchLiveExchangeRates(false).then((payload) => {
      if (cancelled) return;
      setRates(payload.rates);
      setRatesSource(payload.source);
      setRatesUpdatedAt(payload.updatedAt);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const runAutoDetection = useCallback(
    async (showNotification = true) => {
      setIsDetecting(true);
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 2500);

      let resolved = detectFromTimezoneAndBrowser();
      try {
        const res = await fetch(GEO_API_URL, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { country?: string };
          if (data?.country && typeof data.country === 'string') {
            resolved = resolveCountryPreset(data.country);
          }
        }
      } catch {
        // Offline / blocked -> keep timezone + browser language fallback
      } finally {
        window.clearTimeout(timeoutId);
      }

      setCountryCodeState(resolved.countryCode);
      setLanguageState(resolved.language);
      setCurrencyState(resolved.currency);
      setIsManualOverride(false);
      writeStoredLocalePrefs({
        countryCode: resolved.countryCode,
        language: resolved.language,
        currency: resolved.currency,
        isManualOverride: false,
      });
      setIsDetecting(false);

      if (showNotification) {
        try {
          sessionStorage.setItem(GEO_TOAST_SHOWN_SESSION_KEY, '1');
        } catch {
          // Ignore sessionStorage restrictions
        }
        triggerGeoToast();
      }
    },
    [triggerGeoToast]
  );

  // Automatic first-visit geo-detection (only when no manual preference exists)
  useEffect(() => {
    if (initialStored?.isManualOverride) return;

    const alreadyShownInSession = (() => {
      try {
        return sessionStorage.getItem(GEO_TOAST_SHOWN_SESSION_KEY) === '1';
      } catch {
        return false;
      }
    })();

    void runAutoDetection(!alreadyShownInSession);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setCountry = useCallback(
    (nextCountryCode: string, syncLocaleAndCurrency = true) => {
      const preset = resolveCountryPreset(nextCountryCode);
      const nextLang = syncLocaleAndCurrency ? preset.language : language;
      const nextCurr = syncLocaleAndCurrency ? preset.currency : currency;

      setCountryCodeState(preset.countryCode);
      if (syncLocaleAndCurrency) {
        setLanguageState(nextLang);
        setCurrencyState(nextCurr);
      }
      setIsManualOverride(true);
      writeStoredLocalePrefs({
        countryCode: preset.countryCode,
        language: nextLang,
        currency: nextCurr,
        isManualOverride: true,
      });
    },
    [language, currency]
  );

  const setLanguage = useCallback(
    (nextLanguage: SupportedLanguage) => {
      setLanguageState(nextLanguage);
      setIsManualOverride(true);
      writeStoredLocalePrefs({
        countryCode,
        language: nextLanguage,
        currency,
        isManualOverride: true,
      });
    },
    [countryCode, currency]
  );

  const setCurrency = useCallback(
    (nextCurrency: SupportedCurrency) => {
      setCurrencyState(nextCurrency);
      setIsManualOverride(true);
      writeStoredLocalePrefs({
        countryCode,
        language,
        currency: nextCurrency,
        isManualOverride: true,
      });
    },
    [countryCode, language]
  );

  const country = COUNTRY_BY_CODE[countryCode] ?? COUNTRY_BY_CODE.US;
  const isRTL = LANGUAGE_META_MAP[language]?.dir === 'rtl';

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language]
  );

  const convertPrice = useCallback(
    (usdAmount: number) => convertFromUSD(usdAmount, currency, rates),
    [currency, rates]
  );

  const formatPrice = useCallback(
    (usdAmount: number, options?: FormatPriceOptions) =>
      formatConvertedPrice(usdAmount, currency, rates, {
        ...options,
        locale: options?.locale ?? LANGUAGE_META_MAP[language]?.intlLocale,
      }),
    [currency, rates, language]
  );

  const rateBadgeText = useMemo(
    () => formatExchangeRateBadge(currency, rates),
    [currency, rates]
  );

  const contextValue = useMemo<LocaleContextValue>(
    () => ({
      countryCode,
      country,
      language,
      currency,
      isRTL,
      isManualOverride,
      isDetecting,
      rates,
      ratesSource,
      ratesUpdatedAt,
      settingsOpen,
      setSettingsOpen,
      setCountry,
      setLanguage,
      setCurrency,
      autoDetectLocale: runAutoDetection,
      t,
      convertPrice,
      formatPrice,
      rateBadgeText,
    }),
    [
      countryCode,
      country,
      language,
      currency,
      isRTL,
      isManualOverride,
      isDetecting,
      rates,
      ratesSource,
      ratesUpdatedAt,
      settingsOpen,
      setCountry,
      setLanguage,
      setCurrency,
      runAutoDetection,
      t,
      convertPrice,
      formatPrice,
      rateBadgeText,
    ]
  );

  const currMeta = CURRENCY_META_MAP[currency];
  const langMeta = LANGUAGE_META_MAP[language];

  return (
    <LocaleContext.Provider value={contextValue}>
      {children}

      {/* Sleek Non-Intrusive Auto-Dismissing Geo-Detection Glass Toast Pill (portaled at z-[9998]) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {geoToastVisible && !settingsOpen && (
              <motion.div
                key="comflu-geo-toast"
                initial={{ opacity: 0, y: -18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.96 }}
                transition={{ duration: 0.3, ease: SILKY_EASE }}
                dir={isRTL ? 'rtl' : 'ltr'}
                className="pointer-events-none fixed inset-x-0 top-[max(0.85rem,env(safe-area-inset-top))] z-[9998] flex justify-center px-3"
              >
                <div className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full border border-black/[0.09] bg-white/92 py-2 pl-3.5 pr-2 text-[#0B0B0F] shadow-[0_14px_38px_rgba(15,23,42,0.16)] backdrop-blur-xl dark:border-white/[0.12] dark:bg-[#14151B]/92 dark:text-white dark:shadow-[0_18px_48px_rgba(0,0,0,0.65)]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/12 text-xs text-[#2563EB] dark:bg-[#2563EB]/22 dark:text-[#60A5FA]">
                    {country.flag || <Globe className="h-3.5 w-3.5" />}
                  </span>

                  <p className="min-w-0 flex-1 truncate text-[11.5px] font-medium leading-tight text-[#0B0B0F] dark:text-white/92">
                    {t('geoToastText', {
                      country: country.nativeName,
                      language: langMeta.nativeName,
                      currency: currMeta.shortLabel,
                    })}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setGeoToastVisible(false);
                      setSettingsOpen(true);
                    }}
                    className="inline-flex h-7 shrink-0 touch-manipulation items-center gap-1 rounded-full bg-[#0B1226] px-2.5 text-[11px] font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>{t('geoToastAction')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGeoToastVisible(false)}
                    aria-label={t('closeLabel')}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#71717A] transition-colors hover:bg-black/[0.06] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:bg-white/[0.1] dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </LocaleContext.Provider>
  );
};

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used inside LocaleProvider');
  }
  return ctx;
}

export function useCurrency() {
  const {
    currency,
    rates,
    ratesSource,
    ratesUpdatedAt,
    setCurrency,
    convertPrice,
    formatPrice,
    rateBadgeText,
  } = useLocale();
  const meta = CURRENCY_META_MAP[currency];
  return {
    currency,
    currencyMeta: meta,
    rates,
    ratesSource,
    ratesUpdatedAt,
    setCurrency,
    convertPrice,
    formatPrice,
    rateBadgeText,
  };
}
