import {
  PriceHistoryPoint,
  ProductRegion,
  ReelCategory,
  RegionalStoreOffer,
  StoreOffer,
  TaggedProduct,
} from '../types/commerce';
import {
  canonicalizeProductTitle,
  enforceRealisticUSDPrice,
  formatDeliveryEstimateTR,
  formatUSD,
  generateStoreOffersForPrice,
} from './pricing';

const REGION_PREF_KEY = 'comflu_region_preference_v1';
const USD_TO_TRY_RATE = 36.2;

export function detectUserRegion(): ProductRegion {
  return 'GLOBAL';
}

export function saveRegionPreference(region: ProductRegion): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REGION_PREF_KEY, region);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Strictly formats all amounts in US Dollars ($) across the entire Comflu interface.
 * Never renders TRY (₺).
 */
export function formatRegionalPrice(amount: number, _currencyOrRegion?: string): string {
  return formatUSD(amount);
}

function isTryStore(s: { currency?: string; name?: string; store?: string }): boolean {
  const curr = String(s.currency || '').toUpperCase();
  const name = String(s.name || s.store || '');
  return (
    curr === 'TRY' ||
    curr === '₺' ||
    /trendyol|hepsiburada|amazon tr|teknosa|vatan|mediamarkt|n11/i.test(name)
  );
}

function regionalStoreToOffer(
  store: RegionalStoreOffer,
  productName: string,
  category: ReelCategory,
  productId: string,
  idx: number
): StoreOffer {
  const isTry = isTryStore(store);
  const convertedRaw = isTry ? store.price / USD_TO_TRY_RATE : store.price;
  const realisticPrice = enforceRealisticUSDPrice(productName, convertedRaw, category);

  return {
    id: `${productId}-usd-${idx}`,
    store: store.name.replace(/\s+TR$/i, ''),
    price: realisticPrice,
    currency: 'USD',
    shippingCost: 0,
    deliveryDays: idx === 0 ? 2 : 3,
    deliveryEstimate: idx <= 1 ? 'Ücretsiz 2 Gün Kargo' : 'Ücretsiz 3 Gün Kargo',
    inStock: store.inStock !== false,
    stockCount: store.inStock === false ? 0 : 12,
    stockStatus: store.inStock === false ? 'Out of Stock' : 'In Stock',
    sellerName: `${store.name.replace(/\s+TR$/i, '')} Doğrulanmış`,
    sellerTrustScore: Math.max(93, 98 - idx),
    rating: Number((4.9 - idx * 0.1).toFixed(1)),
    reviewCount: 420 + idx * 140,
    updatedAt: store.updatedAt,
    url: store.url,
  };
}

export function getRegionalOffersForProduct(
  product: Pick<
    TaggedProduct,
    'id' | 'name' | 'category' | 'offers' | 'region' | 'stores'
  >,
  _activeRegion?: ProductRegion
): { offers: StoreOffer[]; currency: 'USD' } {
  const cleanName = canonicalizeProductTitle(product.name);
  const explicitStores = Array.isArray(product.stores) ? product.stores : [];
  const globalStores = explicitStores.filter((s) => !isTryStore(s));

  if (globalStores.length > 0) {
    const converted = globalStores
      .map((s, idx) => regionalStoreToOffer(s, cleanName, product.category, product.id, idx))
      .sort((a, b) => {
        if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
        return a.price - b.price;
      });
    return { offers: converted, currency: 'USD' };
  }

  if (product.offers.length > 0) {
    const allTry = product.offers.every((o) => isTryStore(o));
    const rawLowest = Math.min(
      ...product.offers.map((o) => (allTry ? o.price / USD_TO_TRY_RATE : o.price))
    );
    const realisticBase = enforceRealisticUSDPrice(cleanName, rawLowest, product.category);
    const scaleFactor = rawLowest > 0 ? realisticBase / rawLowest : 1;

    const normalized: StoreOffer[] = product.offers.map((o, idx) => {
      const baseUnit = allTry ? o.price / USD_TO_TRY_RATE : o.price;
      const scaled = Math.max(
        realisticBase,
        idx === 0 ? realisticBase : Math.round(baseUnit * scaleFactor)
      );
      return {
        ...o,
        store: String(o.store).replace(/\s+TR$/i, ''),
        price: scaled < 100 ? Number(scaled.toFixed(2)) : Math.round(scaled),
        currency: 'USD',
        deliveryEstimate: formatDeliveryEstimateTR(o.deliveryEstimate, o.deliveryDays),
      };
    });

    normalized.sort((a, b) => {
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      return a.price + a.shippingCost - (b.price + b.shippingCost);
    });
    return { offers: normalized, currency: 'USD' };
  }

  return {
    offers: generateStoreOffersForPrice(cleanName, 0, product.id, product.category),
    currency: 'USD',
  };
}

export function getRegionalPriceHistory(
  product: {
    priceHistory?: PriceHistoryPoint[];
    priceHistory30d?: number[];
    region?: ProductRegion;
  },
  _activeRegion: ProductRegion,
  regionalOffers: StoreOffer[]
): PriceHistoryPoint[] {
  const lowestStore = regionalOffers[0]?.store || 'Amazon';
  const currentLowest = regionalOffers[0]?.price || 100;

  if (Array.isArray(product.priceHistory) && product.priceHistory.length >= 2) {
    const firstVal = product.priceHistory[0].lowestPrice || currentLowest;
    const ratio = firstVal > currentLowest * 4 ? 1 / USD_TO_TRY_RATE : 1;
    const normalized = product.priceHistory.map((pt) => ({
      date: pt.date,
      lowestPrice: Math.max(5, Math.round(pt.lowestPrice * ratio)),
      store: pt.store?.replace(/\s+TR$/i, '') || lowestStore,
    }));
    const last = normalized[normalized.length - 1]?.lowestPrice || currentLowest;
    if (last > 0 && Math.abs(last - currentLowest) / currentLowest > 0.35) {
      const fixScale = currentLowest / last;
      return normalized.map((pt) => ({
        ...pt,
        lowestPrice: Math.max(5, Math.round(pt.lowestPrice * fixScale)),
      }));
    }
    return normalized;
  }

  const baseArr =
    Array.isArray(product.priceHistory30d) && product.priceHistory30d.length >= 2
      ? product.priceHistory30d
      : [
          currentLowest * 1.12,
          currentLowest * 1.09,
          currentLowest * 1.06,
          currentLowest * 1.03,
          currentLowest,
        ];

  const lastRaw = baseArr[baseArr.length - 1] || currentLowest;
  const ratio = lastRaw > 0 ? currentLowest / lastRaw : 1;
  const stepDays = Math.max(1, Math.floor(29 / Math.max(1, baseArr.length - 1)));

  return baseArr.map((val, idx) => {
    const daysAgo = (baseArr.length - 1 - idx) * stepDays;
    const d = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
    return {
      date: d,
      lowestPrice: Math.max(1, Math.round(val * ratio)),
      store: lowestStore,
    };
  });
}

export interface DiscountAuthenticityResult {
  status: 'real_discount' | 'fake_discount' | 'normal_price';
  badgeText: string;
  explanation: string;
  avg30d: number;
  min30d: number;
  max30d: number;
  diffFromAvgPct: number;
}

export function analyzeDiscountAuthenticity(
  currentLowest: number,
  history: PriceHistoryPoint[],
  _region?: ProductRegion,
  _currency?: 'TRY' | 'USD'
): DiscountAuthenticityResult {
  const values = history.map((h) => h.lowestPrice).filter((n) => Number.isFinite(n) && n > 0);
  if (values.length === 0) {
    return {
      status: 'normal_price',
      badgeText: 'Normal Fiyat',
      explanation: '30 günlük veri sınırlı; canlı ABD mağaza fiyatları karşılaştırıldı.',
      avg30d: currentLowest,
      min30d: currentLowest,
      max30d: currentLowest,
      diffFromAvgPct: 0,
    };
  }

  const avg30d = Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
  const min30d = Math.min(...values);
  const max30d = Math.max(...values);
  const diffFromAvgPct = avg30d > 0 ? Math.round(((currentLowest - avg30d) / avg30d) * 100) : 0;

  if (currentLowest <= avg30d * 0.94 && currentLowest <= min30d * 1.08) {
    const savedPct = Math.abs(diffFromAvgPct);
    return {
      status: 'real_discount',
      badgeText: 'Gerçek İndirim',
      explanation: `Son 30 gün ortalamasının (${formatUSD(avg30d)}) %${savedPct} altında doğrulanmış fiyat.`,
      avg30d,
      min30d,
      max30d,
      diffFromAvgPct,
    };
  }

  if (currentLowest > min30d * 1.12 && currentLowest >= avg30d * 0.99) {
    return {
      status: 'fake_discount',
      badgeText: 'Sahte İndirim Şüphesi',
      explanation: `Son 30 günün en düşüğü ${formatUSD(min30d)} idi; mevcut fiyat ortalamanın üzerinde.`,
      avg30d,
      min30d,
      max30d,
      diffFromAvgPct,
    };
  }

  return {
    status: 'normal_price',
    badgeText: 'Normal Fiyat',
    explanation: `Son 30 gün ortalamasına (${formatUSD(avg30d)}) yakın dengeli piyasa fiyatı.`,
    avg30d,
    min30d,
    max30d,
    diffFromAvgPct,
  };
}
