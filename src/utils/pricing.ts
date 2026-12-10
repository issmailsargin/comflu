import { BudgetAlternative, SortOption, StoreName, StoreOffer } from '../types/commerce';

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

export function formatTRY(amount: number): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '₺0';
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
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
  if (Number.isNaN(date.getTime())) return 'Bugün, güncel';
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isToday) {
    return `Bugün, ${timeStr}`;
  }

  const dateStr = date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${dateStr}, ${timeStr}`;
}

/**
 * Direct verified Turkish marketplace search URLs (Trendyol, Hepsiburada, Amazon TR, N11)
 */
export function buildStoreSearchUrl(store: StoreName, productName: string): string {
  const q = encodeURIComponent(productName.trim());
  switch (store) {
    case 'Trendyol':
      return `https://www.trendyol.com/sr?q=${q}`;
    case 'Hepsiburada':
      return `https://www.hepsiburada.com/ara?q=${q}`;
    case 'Amazon TR':
      return `https://www.amazon.com.tr/s?k=${q}`;
    case 'N11':
      return `https://www.n11.com/arama?q=${q}`;
  }
}

export function buildComparisonUrls(productName: string): {
  akakceUrl: string;
  cimriUrl: string;
} {
  const q = encodeURIComponent(productName.trim());
  return {
    akakceUrl: `https://www.akakce.com/arama/?q=${q}`,
    cimriUrl: `https://www.cimri.com/arama?q=${q}`,
  };
}

export function generateStoreOffersForPrice(
  productName: string,
  basePriceTRY: number,
  seedId: string
): StoreOffer[] {
  const safeBase = Math.max(150, Math.round(basePriceTRY));
  return [
    {
      id: `${seedId}-trendyol`,
      store: 'Trendyol',
      price: Math.round(safeBase * 0.96),
      shippingCost: 0,
      deliveryDays: 1,
      deliveryEstimate: 'Yarın Kapında',
      inStock: true,
      stockCount: 16,
      sellerName: 'Trendyol Resmi Satıcı',
      rating: 4.8,
      reviewCount: 482,
      url: buildStoreSearchUrl('Trendyol', productName),
    },
    {
      id: `${seedId}-amazontr`,
      store: 'Amazon TR',
      price: Math.round(safeBase * 0.98),
      shippingCost: 0,
      deliveryDays: 1,
      deliveryEstimate: 'Prime ile Yarın',
      inStock: true,
      stockCount: 12,
      sellerName: 'Amazon.com.tr',
      rating: 4.9,
      reviewCount: 394,
      url: buildStoreSearchUrl('Amazon TR', productName),
    },
    {
      id: `${seedId}-hepsiburada`,
      store: 'Hepsiburada',
      price: safeBase,
      shippingCost: 0,
      deliveryDays: 2,
      deliveryEstimate: 'HepsiJet 1-2 Gün',
      inStock: true,
      stockCount: 9,
      sellerName: 'Hepsiburada',
      rating: 4.8,
      reviewCount: 318,
      url: buildStoreSearchUrl('Hepsiburada', productName),
    },
    {
      id: `${seedId}-n11`,
      store: 'N11',
      price: Math.round(safeBase * 1.03),
      shippingCost: 49,
      deliveryDays: 3,
      deliveryEstimate: '2-3 İş Günü',
      inStock: true,
      stockCount: 6,
      sellerName: 'Yetkili Mağaza',
      rating: 4.6,
      reviewCount: 145,
      url: buildStoreSearchUrl('N11', productName),
    },
  ];
}

export function generateBudgetAlternatives(
  productName: string,
  basePriceTRY: number,
  seedId: string
): BudgetAlternative[] {
  const safeBase = Math.max(200, Math.round(basePriceTRY));
  const prefix = productName.split(' ').slice(0, 2).join(' ');
  return [
    {
      id: `${seedId}-alt-1`,
      name: `${prefix} Fiyat/Performans Muadili`,
      brand: 'Fırsat Seçimi',
      price: Math.round(safeBase * 0.54),
      store: 'Trendyol',
      reason: 'Benzer performans ve kullanıcı puanıyla yarı fiyatına alternatif',
      url: buildStoreSearchUrl('Trendyol', `${productName} alternatif`),
    },
    {
      id: `${seedId}-alt-2`,
      name: `${prefix} Günlük Seri Alternatif`,
      brand: 'Ekonomik',
      price: Math.round(safeBase * 0.66),
      store: 'Hepsiburada',
      reason: 'Ücretsiz kargo ve yüksek yorum puanlı bütçe dostu seçenek',
      url: buildStoreSearchUrl('Hepsiburada', `${productName} muadil`),
    },
  ];
}
