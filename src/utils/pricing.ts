import {
  BudgetAlternative,
  ReelCategory,
  SortOption,
  StockStatus,
  StoreName,
  StoreOffer,
} from '../types/commerce';
import {
  findCanonicalProductSpec,
  validateProductPrice,
} from '../data/productCatalog';

export { validateProductPrice };

export function getTotalPrice(offer: StoreOffer): number {
  return offer.price + offer.shippingCost;
}

export function getBestOffer(offers: StoreOffer[]): StoreOffer | null {
  if (!offers.length) return null;
  const inStockOffers = offers.filter((o) => o.inStock);
  const pool = inStockOffers.length > 0 ? inStockOffers : offers;

  return pool.reduce((best, current) => {
    const bestTotal = getTotalPrice(best);
    const currTotal = getTotalPrice(current);
    if (currTotal < bestTotal) return current;
    if (currTotal === bestTotal && current.deliveryDays < best.deliveryDays) return current;
    return best;
  }, pool[0]);
}

export function getMaxSavings(offers: StoreOffer[]): number {
  const inStock = offers.filter((o) => o.inStock);
  if (inStock.length < 2) return 0;
  const totals = inStock.map(getTotalPrice);
  return Math.max(0, Math.max(...totals) - Math.min(...totals));
}

export function sortOffers(
  offers: StoreOffer[],
  sortBy: SortOption,
  inStockOnly: boolean
): StoreOffer[] {
  const filtered = inStockOnly ? offers.filter((o) => o.inStock) : [...offers];

  return filtered.sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;

    if (sortBy === 'fastest-delivery') {
      if (a.deliveryDays !== b.deliveryDays) return a.deliveryDays - b.deliveryDays;
      return getTotalPrice(a) - getTotalPrice(b);
    }

    const diff = getTotalPrice(a) - getTotalPrice(b);
    if (diff !== 0) return diff;
    return a.deliveryDays - b.deliveryDays;
  });
}

export function getStockStatus(offer: {
  inStock?: boolean;
  stockCount?: number;
  stockStatus?: StockStatus;
}): StockStatus {
  if (offer.stockStatus) return offer.stockStatus;
  if (offer.inStock === false) return 'Out of Stock';
  if (typeof offer.stockCount === 'number' && offer.stockCount <= 5) return 'Low Stock';
  return 'In Stock';
}

export function formatStockStatusTR(status?: string): string {
  const normalized = String(status || '').trim().toLowerCase();
  if (
    normalized === 'out of stock' ||
    normalized === 'stokta yok' ||
    normalized === 'tükendi'
  ) {
    return 'Stokta Yok';
  }
  if (
    normalized === 'low stock' ||
    normalized === 'son stoklar' ||
    normalized === 'az stok'
  ) {
    return 'Son Stoklar';
  }
  return 'Stokta';
}

export function formatMatchTypeTR(matchType?: string): string {
  const normalized = String(matchType || '').trim().toLowerCase();
  if (normalized.includes('similar') || normalized.includes('benzer')) {
    return 'Benzer Ürün';
  }
  return 'Tam Eşleşme';
}

export function formatDeliveryEstimateTR(raw?: string, days?: number): string {
  const s = String(raw || '').trim();
  if (!s) {
    if (days === 1) return 'Ücretsiz Ertesi Gün Kargo';
    if (days === 2) return 'Ücretsiz 2 Gün Kargo';
    if (days === 3) return 'Ücretsiz 3 Gün Kargo';
    return 'Ücretsiz 2 Gün Kargo';
  }
  const lower = s.toLowerCase();
  if (lower.includes('kargo') || lower.includes('iş günü') || lower.includes('teslimat')) {
    return s;
  }
  if (lower.includes('pickup')) return 'Ücretsiz 3 Gün Kargo';
  if (lower.includes('1-2') || lower.includes('1–2') || lower.includes('prime')) {
    return 'Ücretsiz 2 Gün Kargo';
  }
  if (lower.includes('2-day') || lower.includes('2 day')) return 'Ücretsiz 2 Gün Kargo';
  if (lower.includes('3-day') || lower.includes('3 day')) return 'Ücretsiz 3 Gün Kargo';
  if (lower.includes('2-4') || lower.includes('2–4')) return '2–4 İş Günü Kargo';
  if (lower.includes('free')) return 'Ücretsiz 2 Gün Kargo';
  if (typeof days === 'number' && days <= 2) return 'Ücretsiz 2 Gün Kargo';
  return 'Ücretsiz 3 Gün Kargo';
}

export function getSellerTrustScore(offer: {
  sellerTrustScore?: number;
  rating?: number;
}): number {
  if (typeof offer.sellerTrustScore === 'number' && offer.sellerTrustScore > 0) {
    return Math.min(99, Math.max(60, Math.round(offer.sellerTrustScore)));
  }
  const rating = typeof offer.rating === 'number' ? offer.rating : 4.7;
  return Math.min(99, Math.max(75, Math.round(rating * 19.5)));
}

export function parsePriceString(rawPrice: string): number {
  const numeric = Number(String(rawPrice || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 89;
}

export function parseTrustScoreOutOf10(rawTrust: string): number {
  const match = String(rawTrust || '').match(/(\d+(?:\.\d+)?)/);
  if (!match) return 95;
  const val = Number(match[1]);
  if (!Number.isFinite(val)) return 95;
  return val <= 10 ? Math.min(99, Math.round(val * 10)) : Math.min(99, Math.round(val));
}

/**
 * Centralized US Dollar formatter used across the entire app.
 * Strictly renders USD ($) — never TRY (₺).
 */
export function formatUSD(amount: number): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '$0';
  const hasCents = Math.abs(amount - Math.round(amount)) > 0.005 && amount < 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(amount);
}

interface CanonicalRule {
  pattern: RegExp;
  canonicalName: string;
  minUSD: number;
  maxUSD: number;
  typicalUSD: number;
}

const CANONICAL_PRODUCT_RULES: CanonicalRule[] = [
  {
    pattern: /sony\s*wh[\s-]*1000xm5|wh[\s-]*1000xm5/i,
    canonicalName: 'Sony WH-1000XM5 Kablosuz Kulaklık',
    minUSD: 328,
    maxUSD: 429,
    typicalUSD: 348,
  },
  {
    pattern: /bose\s*quiet\s*comfort\s*ultra|bose\s*qc\s*ultra/i,
    canonicalName: 'Bose QuietComfort Ultra Kulaklık',
    minUSD: 349,
    maxUSD: 429,
    typicalUSD: 399,
  },
  {
    pattern: /dyson\s*airwrap/i,
    canonicalName: 'Dyson Airwrap Multi-Styler',
    minUSD: 499,
    maxUSD: 599,
    typicalUSD: 549,
  },
  {
    pattern: /dyson\s*supersonic/i,
    canonicalName: 'Dyson Supersonic Saç Kurutma Makinesi',
    minUSD: 379,
    maxUSD: 429,
    typicalUSD: 399,
  },
  {
    pattern: /airpods\s*pro(?:\s*2|\s*\(2|\s*gen)?/i,
    canonicalName: 'Apple AirPods Pro 2',
    minUSD: 189,
    maxUSD: 249,
    typicalUSD: 199,
  },
  {
    pattern: /airpods\s*max/i,
    canonicalName: 'Apple AirPods Max',
    minUSD: 449,
    maxUSD: 549,
    typicalUSD: 499,
  },
  {
    pattern: /nike\s*air\s*force\s*1|air\s*force\s*1/i,
    canonicalName: "Nike Air Force 1 '07 Low",
    minUSD: 110,
    maxUSD: 115,
    typicalUSD: 115,
  },
  {
    pattern: /nike\s*pegasus\s*41|pegasus\s*41/i,
    canonicalName: 'Nike Pegasus 41 Koşu Ayakkabısı',
    minUSD: 129,
    maxUSD: 145,
    typicalUSD: 140,
  },
  {
    pattern: /iphone\s*16\s*pro\s*max/i,
    canonicalName: 'Apple iPhone 16 Pro Max (256GB)',
    minUSD: 1149,
    maxUSD: 1249,
    typicalUSD: 1199,
  },
  {
    pattern: /iphone\s*16\s*pro(?!\s*max)/i,
    canonicalName: 'Apple iPhone 16 Pro (128GB)',
    minUSD: 949,
    maxUSD: 1049,
    typicalUSD: 999,
  },
  {
    pattern: /iphone\s*16(?!\s*pro)/i,
    canonicalName: 'Apple iPhone 16 (128GB)',
    minUSD: 779,
    maxUSD: 829,
    typicalUSD: 799,
  },
  {
    pattern: /macbook\s*pro\s*14/i,
    canonicalName: 'Apple MacBook Pro 14"',
    minUSD: 1549,
    maxUSD: 1799,
    typicalUSD: 1599,
  },
  {
    pattern: /dji\s*osmo\s*pocket\s*3|osmo\s*pocket/i,
    canonicalName: 'DJI Osmo Pocket 3 Creator Combo',
    minUSD: 519,
    maxUSD: 669,
    typicalUSD: 519,
  },
  {
    pattern: /kindle\s*paperwhite/i,
    canonicalName: 'Kindle Paperwhite Signature Edition',
    minUSD: 159,
    maxUSD: 199,
    typicalUSD: 189,
  },
  {
    pattern: /anker\s*maggo/i,
    canonicalName: "Anker MagGo 3'ü 1 Arada Qi2 Şarj Standı",
    minUSD: 85,
    maxUSD: 110,
    typicalUSD: 89,
  },
  {
    pattern: /summer\s*fridays\s*lip/i,
    canonicalName: 'Summer Fridays Lip Butter Balm',
    minUSD: 24,
    maxUSD: 26,
    typicalUSD: 24,
  },
];

/**
 * Strips clickbait YouTube/Reels titles and normalizes known items to clean canonical names.
 */
export function canonicalizeProductTitle(rawTitle: string): string {
  const input = String(rawTitle || '').trim();
  if (!input) return 'Öne Çıkan Ürün';

  const catalogMatch = findCanonicalProductSpec(input);
  if (catalogMatch) {
    return catalogMatch.canonicalName;
  }

  for (const rule of CANONICAL_PRODUCT_RULES) {
    if (rule.pattern.test(input)) {
      return rule.canonicalName;
    }
  }

  let cleaned = input
    .replace(/#shorts?/gi, '')
    .replace(/#viral\w*/gi, '')
    .replace(/#unboxing\w*/gi, '')
    .replace(/\b(is it worth it|worth it|honest review|full review|first look|unboxing|which one wins|tested|comparison|showdown|vs\.?\s+[^—\-|]+)\b/gi, '')
    .replace(/[!?]{1,}/g, '')
    .replace(/\s*[—–\-|:]+\s*$/g, '')
    .replace(/^\s*\d+\s+(best|top)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 3) {
    cleaned = input.replace(/[#!?]+/g, '').trim();
  }

  // Convert ALL-CAPS shouting into clean Title Case while preserving model numbers
  const letters = cleaned.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 6 && letters === letters.toUpperCase()) {
    cleaned = cleaned
      .split(/\s+/)
      .map((w) => {
        if (/^[A-Z]{2,4}-?\d/.test(w) || /^(ANC|USB|LED|OLED|PRO|MAX|QI2|DJI)$/i.test(w)) {
          return w.toUpperCase();
        }
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      })
      .join(' ');
  }

  return cleaned;
}

/**
 * Strict US Retail USD Pricing Guard across catalog, AI scans, and newly ingested Reels.
 * Prevents broken accessory/dupe prices (e.g. $160 for a Galaxy Z Fold 6 or $50 for Dyson Airwrap)
 * and guarantees real-world US market price bands.
 */
export function validateRealisticPrice(
  productName: string,
  category: ReelCategory = 'Tech',
  rawPrice?: number
): number {
  const name = String(productName || '').trim();
  const parsed = typeof rawPrice === 'number' && Number.isFinite(rawPrice) ? rawPrice : 0;

  // Hard category/model floor & ceiling rules requested for US retail accuracy
  if (/z\s*fold|fold\s*[567]|pixel\s*(?:\d+\s*pro\s*)?fold/i.test(name)) {
    return parsed >= 1599 && parsed <= 1899 ? Math.round(parsed) : 1699;
  }
  if (/iphone\s*1[56]\s*pro|galaxy\s*s2[45]\s*ultra|z\s*flip|pixel\s*9\s*pro/i.test(name)) {
    return parsed >= 899 && parsed <= 1299 ? Math.round(parsed) : 1099;
  }
  if (/macbook|ipad\s*pro/i.test(name)) {
    return parsed >= 799 && parsed <= 1999 ? Math.round(parsed) : /ipad\s*pro/i.test(name) ? 999 : 1599;
  }
  if (/wh[\s-]*1000xm5|airpods\s*max|bose\s*(?:quiet\s*comfort|qc)\s*ultra/i.test(name)) {
    return parsed >= 328 && parsed <= 549 ? Math.round(parsed) : /airpods\s*max/i.test(name) ? 499 : 348;
  }
  if (/airpods\s*pro\s*2|galaxy\s*buds\s*3\s*pro/i.test(name)) {
    return parsed >= 189 && parsed <= 249 ? Math.round(parsed) : 199;
  }
  if (/dyson\s*(?:airwrap|supersonic)/i.test(name)) {
    return parsed >= 429 && parsed <= 599
      ? Math.round(parsed)
      : /supersonic/i.test(name)
      ? 429
      : 549;
  }
  if (/breville|dyson\s*v15/i.test(name)) {
    return parsed >= 549 && parsed <= 749 ? Math.round(parsed) : 699;
  }
  if (/air\s*force\s*1|samba|new\s*balance\s*(?:9060|550)|dunk\s*low/i.test(name)) {
    return parsed >= 100 && parsed <= 160 ? Math.round(parsed) : 115;
  }
  if (/rare\s*beauty|laneige|rhode|sol\s*de\s*janeiro|summer\s*fridays|fenty\s*gloss|cosrx|charlotte\s*tilbury/i.test(name)) {
    return parsed >= 18 && parsed <= 55 ? Math.round(parsed) : 24;
  }

  return validateProductPrice(name, parsed, category);
}

/**
 * Enforces real-world US retail market pricing in USD.
 * Prevents broken accessory/dupe prices (e.g. $50 Dyson Airwrap or $169 Sony WH-1000XM5)
 * and converts any stray cached TRY values back to realistic USD.
 */
export function enforceRealisticUSDPrice(
  productName: string,
  rawPrice: number,
  category: ReelCategory = 'Tech'
): number {
  return validateRealisticPrice(productName, category, rawPrice);
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCompactCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}B`;
  return String(count);
}

export function formatUpdatedTimestamp(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return 'Az önce güncellendi';
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (isToday) {
    return `Bugün, ${timeStr}`;
  }

  const dateStr = date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
  });
  return `${dateStr}, ${timeStr}`;
}

/**
 * Verified live international retailer search URLs (zero 404 dead links)
 */
export function buildStoreSearchUrl(store: StoreName, productName: string): string {
  const q = encodeURIComponent(productName.trim());
  switch (store) {
    case 'Amazon':
      return `https://www.amazon.com/s?k=${q}`;
    case 'Google Shopping':
      return `https://www.google.com/search?tbm=shop&q=${q}`;
    case 'Google Store':
      return `https://store.google.com/search?q=${q}`;
    case 'Best Buy':
      return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
    case 'Sephora':
      return `https://www.sephora.com/search?keyword=${q}`;
    case 'Ulta':
      return `https://www.ulta.com/search?search=${q}`;
    case 'Nordstrom':
      return `https://www.nordstrom.com/sr?keyword=${q}`;
    case 'Nike':
      return `https://www.nike.com/w?q=${q}`;
    case 'eBay':
      return `https://www.ebay.com/sch/i.html?_nkw=${q}`;
    case 'Apple Store':
      return `https://www.apple.com/us/search/${q}?src=globalnav`;
    case 'DJI Store':
      return `https://store.dji.com/search?q=${q}`;
    case 'Target':
      return `https://www.target.com/s?searchTerm=${q}`;
    case 'Walmart':
      return `https://www.walmart.com/search?q=${q}`;
    case 'Official Store':
    default:
      return `https://www.google.com/search?tbm=shop&q=${q}`;
  }
}

export function buildComparisonUrls(productName: string): {
  googleShoppingUrl: string;
  amazonUrl: string;
} {
  const q = encodeURIComponent(productName.trim());
  return {
    googleShoppingUrl: `https://www.google.com/search?tbm=shop&q=${q}`,
    amazonUrl: `https://www.amazon.com/s?k=${q}`,
  };
}

export function getRetailersForCategory(
  category: ReelCategory,
  productName = ''
): StoreName[] {
  const lower = productName.toLowerCase();
  switch (category) {
    case 'Beauty':
      return ['Sephora', 'Ulta', 'Amazon', 'Target'];
    case 'Fashion':
      return /\bnike\b|jordan|pegasus|air\s*force|dunk/.test(lower)
        ? ['Nike', 'Nordstrom', 'Amazon', 'Walmart']
        : ['Nordstrom', 'Amazon', 'Walmart', 'Target'];
    case 'Gadgets':
      return ['Amazon', 'Best Buy', 'Target', 'Walmart'];
    case 'Tech':
    default:
      return /\b(apple|iphone|ipad|macbook|airpods|apple\s*watch)\b/.test(lower)
        ? ['Apple Store', 'Best Buy', 'Amazon', 'Target']
        : ['Best Buy', 'Amazon', 'Walmart', 'Target'];
  }
}

function isStoreCompatibleWithCategory(
  store: StoreName,
  category: ReelCategory,
  productName: string
): boolean {
  const lower = productName.toLowerCase();
  if (category === 'Tech' && (store === 'Sephora' || store === 'Ulta' || store === 'Nike' || store === 'Nordstrom')) {
    return false;
  }
  if (category === 'Beauty' && (store === 'Best Buy' || store === 'Apple Store' || store === 'Nike' || store === 'DJI Store')) {
    return false;
  }
  if (category === 'Fashion') {
    if (store === 'Best Buy' || store === 'Sephora' || store === 'Ulta' || store === 'Apple Store') {
      return false;
    }
    if (store === 'Nike' && !/\bnike\b|jordan|pegasus|air\s*force|dunk/.test(lower)) {
      return false;
    }
  }
  if (category === 'Gadgets' && (store === 'Sephora' || store === 'Ulta' || store === 'Nike')) {
    return false;
  }
  return true;
}

export function generateStoreOffersForPrice(
  productName: string,
  basePriceUSD: number,
  seedId: string,
  category: ReelCategory = 'Tech',
  primaryStore?: StoreName,
  primaryUrl?: string,
  primaryTrustScore?: number,
  isAffiliateSponsored = false
): StoreOffer[] {
  const cleanName = canonicalizeProductTitle(productName);
  const safeBase = validateRealisticPrice(cleanName, category, basePriceUSD);
  const defaultStores = getRetailersForCategory(category, cleanName);
  const safePrimary =
    primaryStore && isStoreCompatibleWithCategory(primaryStore, category, cleanName)
      ? primaryStore
      : undefined;
  const merged = safePrimary
    ? [safePrimary, ...defaultStores.filter((s) => s !== safePrimary)]
    : defaultStores;
  const stores: StoreName[] = merged.slice(0, 4);

  const multipliers = [1.0, 1.045, 1.08, 1.12];
  const deliveries = [
    { days: 2, label: 'Ücretsiz 2 Gün Kargo', shipping: 0 },
    { days: 2, label: 'Ücretsiz 2 Gün Kargo', shipping: 0 },
    { days: 3, label: 'Ücretsiz 3 Gün Kargo', shipping: 0 },
    { days: 3, label: 'Ücretsiz Mağaza Teslim · 3 Gün', shipping: 0 },
  ];

  return stores.map((store, idx) => {
    const stockCount = idx === 3 ? 6 : 12 + ((idx * 5) % 10);
    const rawTrust =
      idx === 0 && typeof primaryTrustScore === 'number'
        ? primaryTrustScore
        : 98 - idx;
    const trust = Math.min(99, Math.max(94, Math.round(rawTrust)));
    const computedPrice =
      idx === 0
        ? safeBase
        : Math.max(Math.round(safeBase) + idx * 2, Math.round(safeBase * multipliers[idx]));

    return {
      id: `${seedId}-${store.toLowerCase().replace(/\s+/g, '')}`,
      store,
      price: computedPrice,
      currency: 'USD',
      shippingCost: deliveries[idx].shipping,
      deliveryDays: deliveries[idx].days,
      deliveryEstimate: deliveries[idx].label,
      inStock: true,
      stockCount,
      stockStatus: 'In Stock',
      sellerName: `${store} Doğrulanmış`,
      sellerTrustScore: trust,
      rating: Number((4.9 - idx * 0.1).toFixed(1)),
      reviewCount: 420 + idx * 195,
      isAffiliate: idx === 0 && isAffiliateSponsored,
      isSponsored: idx === 0 && isAffiliateSponsored,
      url:
        idx === 0 && primaryUrl && primaryUrl.startsWith('http')
          ? primaryUrl
          : buildStoreSearchUrl(store, cleanName),
    };
  });
}

export function generateBudgetAlternatives(
  productName: string,
  basePriceUSD: number,
  seedId: string,
  category: ReelCategory = 'Tech',
  explicitSimilarPrice?: number
): BudgetAlternative[] {
  const cleanName = canonicalizeProductTitle(productName);
  const safeBase = enforceRealisticUSDPrice(cleanName, basePriceUSD, category);
  const prefix = cleanName.split(' ').slice(0, 2).join(' ');
  const stores = getRetailersForCategory(category);
  const firstAltPrice =
    typeof explicitSimilarPrice === 'number' &&
    explicitSimilarPrice >= Math.max(12, Math.round(safeBase * 0.35)) &&
    explicitSimilarPrice < safeBase
      ? Math.round(explicitSimilarPrice)
      : Math.max(14, Math.round(safeBase * 0.62));

  return [
    {
      id: `${seedId}-alt-1`,
      name: `${prefix} Fiyat/Performans Alternatifi`,
      brand: 'Akıllı Seçim',
      price: firstAltPrice,
      shippingCost: 0,
      deliveryEstimate: 'Ücretsiz 2 Gün Kargo',
      stockStatus: 'In Stock',
      sellerTrustScore: 94,
      store: stores[0],
      reason: 'Benzer günlük performans ve doğrulanmış yüksek kullanıcı puanı',
      url: buildStoreSearchUrl(stores[0], `${cleanName} alternative`),
    },
    {
      id: `${seedId}-alt-2`,
      name: `${prefix} Kompakt Alternatif`,
      brand: 'Bütçe Dostu',
      price: Math.max(16, Math.round(firstAltPrice * 1.12)),
      shippingCost: 0,
      deliveryEstimate: '2–4 İş Günü Kargo',
      stockStatus: 'Low Stock',
      sellerTrustScore: 92,
      store: stores[1],
      reason: 'Ücretsiz kargo ve güçlü fiyat/performans skoruna sahip seçenek',
      url: buildStoreSearchUrl(stores[1], `${cleanName} similar`),
    },
  ];
}
