export type SupportedCurrency = 'USD' | 'TRY' | 'EUR' | 'GBP' | 'SAR' | 'AED' | 'CAD';

export interface CurrencyMeta {
  code: SupportedCurrency;
  symbol: string;
  shortLabel: string;
  name: string;
  locale: string;
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  {
    code: 'USD',
    symbol: '$',
    shortLabel: '$ USD',
    name: 'US Dollar',
    locale: 'en-US',
  },
  {
    code: 'TRY',
    symbol: '₺',
    shortLabel: '₺ TRY',
    name: 'Türk Lirası',
    locale: 'tr-TR',
  },
  {
    code: 'EUR',
    symbol: '€',
    shortLabel: '€ EUR',
    name: 'Euro',
    locale: 'de-DE',
  },
  {
    code: 'GBP',
    symbol: '£',
    shortLabel: '£ GBP',
    name: 'British Pound',
    locale: 'en-GB',
  },
  {
    code: 'SAR',
    symbol: '﷼',
    shortLabel: 'SAR',
    name: 'Saudi Riyal',
    locale: 'ar-SA',
  },
  {
    code: 'AED',
    symbol: 'د.إ',
    shortLabel: 'AED',
    name: 'UAE Dirham',
    locale: 'en-AE',
  },
  {
    code: 'CAD',
    symbol: 'CA$',
    shortLabel: 'CA$ CAD',
    name: 'Canadian Dollar',
    locale: 'en-CA',
  },
];

export const CURRENCY_META_MAP: Record<SupportedCurrency, CurrencyMeta> =
  SUPPORTED_CURRENCIES.reduce(
    (acc, item) => {
      acc[item.code] = item;
      return acc;
    },
    {} as Record<SupportedCurrency, CurrencyMeta>
  );

export type ExchangeRatesMap = Record<SupportedCurrency, number> & {
  JPY?: number;
};

export const FALLBACK_EXCHANGE_RATES: ExchangeRatesMap = {
  USD: 1,
  TRY: 36.5,
  EUR: 0.92,
  GBP: 0.79,
  SAR: 3.75,
  AED: 3.67,
  CAD: 1.39,
  JPY: 154,
};

interface CachedRatesPayload {
  rates: ExchangeRatesMap;
  updatedAt: number;
  source: 'live' | 'fallback';
}

const FX_CACHE_KEY = 'comflu_fx_rates_v1';
const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FX_API_URL = 'https://open.er-api.com/v6/latest/USD';

function sanitizeRates(raw: Record<string, unknown> | null | undefined): ExchangeRatesMap {
  const result: ExchangeRatesMap = { ...FALLBACK_EXCHANGE_RATES };
  if (!raw || typeof raw !== 'object') return result;

  const keys: Array<keyof ExchangeRatesMap> = [
    'USD',
    'TRY',
    'EUR',
    'GBP',
    'SAR',
    'AED',
    'CAD',
    'JPY',
  ];

  for (const key of keys) {
    const val = Number(raw[key]);
    if (Number.isFinite(val) && val > 0) {
      result[key] = val;
    }
  }
  result.USD = 1;
  return result;
}

export function readCachedExchangeRates(): CachedRatesPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedRatesPayload>;
    if (!parsed?.rates || typeof parsed.updatedAt !== 'number') return null;
    return {
      rates: sanitizeRates(parsed.rates as Record<string, unknown>),
      updatedAt: parsed.updatedAt,
      source: parsed.source === 'live' ? 'live' : 'fallback',
    };
  } catch {
    return null;
  }
}

export async function fetchLiveExchangeRates(forceRefresh = false): Promise<CachedRatesPayload> {
  const cached = readCachedExchangeRates();
  const now = Date.now();
  if (
    !forceRefresh &&
    cached &&
    cached.source === 'live' &&
    now - cached.updatedAt < FX_CACHE_TTL_MS
  ) {
    return cached;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(FX_API_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`FX API HTTP ${res.status}`);
    }
    const json = (await res.json()) as { result?: string; rates?: Record<string, unknown> };
    if (!json || typeof json.rates !== 'object') {
      throw new Error('Invalid FX payload');
    }

    const payload: CachedRatesPayload = {
      rates: sanitizeRates(json.rates),
      updatedAt: now,
      source: 'live',
    };
    try {
      localStorage.setItem(FX_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota restrictions
    }
    return payload;
  } catch {
    if (cached) return cached;
    return {
      rates: { ...FALLBACK_EXCHANGE_RATES },
      updatedAt: now,
      source: 'fallback',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Converts a realistic USD base price to the target currency using live exchange rates.
 * Never swaps currency symbols without applying real FX math.
 */
export function convertFromUSD(
  usdAmount: number,
  currency: SupportedCurrency,
  rates: ExchangeRatesMap
): number {
  const safeUsd = Number.isFinite(usdAmount) ? Math.max(0, usdAmount) : 0;
  const rate = rates[currency] ?? FALLBACK_EXCHANGE_RATES[currency] ?? 1;
  return safeUsd * rate;
}

export interface FormatPriceOptions {
  showDecimals?: boolean;
  locale?: string;
}

export function formatConvertedPrice(
  usdAmount: number,
  currency: SupportedCurrency,
  rates: ExchangeRatesMap,
  options?: FormatPriceOptions
): string {
  const converted = convertFromUSD(usdAmount, currency, rates);
  const meta = CURRENCY_META_MAP[currency] ?? CURRENCY_META_MAP.USD;
  const formatLocale = options?.locale || meta.locale;

  const hasFraction = Math.abs(converted % 1) > 0.005;
  const useDecimals =
    typeof options?.showDecimals === 'boolean'
      ? options.showDecimals
      : currency === 'USD' || currency === 'EUR' || currency === 'GBP' || currency === 'CAD'
      ? converted < 20 && hasFraction
      : false;

  const rounded = useDecimals ? Math.round(converted * 100) / 100 : Math.round(converted);

  // Clean consistent formatting for SAR / AED so numbers stay legible in LTR & RTL alike
  if (currency === 'SAR' || currency === 'AED') {
    const numStr = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: useDecimals ? 2 : 0,
      maximumFractionDigits: useDecimals ? 2 : 0,
    }).format(rounded);
    return currency === 'SAR' ? `SAR ${numStr}` : `AED ${numStr}`;
  }

  try {
    return new Intl.NumberFormat(formatLocale, {
      style: 'currency',
      currency,
      currencyDisplay: currency === 'CAD' ? 'symbol' : 'narrowSymbol',
      minimumFractionDigits: useDecimals ? 2 : 0,
      maximumFractionDigits: useDecimals ? 2 : 0,
    }).format(rounded);
  } catch {
    const fallbackNum = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: useDecimals ? 2 : 0,
      maximumFractionDigits: useDecimals ? 2 : 0,
    }).format(rounded);
    return `${meta.symbol}${fallbackNum}`;
  }
}

export function formatExchangeRateBadge(
  currency: SupportedCurrency,
  rates: ExchangeRatesMap
): string {
  if (currency === 'USD') return '1 USD = $1.00';
  const rate = rates[currency] ?? FALLBACK_EXCHANGE_RATES[currency] ?? 1;
  const meta = CURRENCY_META_MAP[currency];
  const formatted = rate >= 10 ? rate.toFixed(2) : rate.toFixed(3).replace(/0$/, '');
  if (currency === 'SAR' || currency === 'AED') {
    return `1 USD = ${formatted} ${currency}`;
  }
  return `1 USD = ${meta.symbol}${formatted}`;
}
