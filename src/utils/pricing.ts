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

export function formatUSD(amount: number): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCompactCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

/**
 * Guaranteed live direct retailer search URLs (never 404, real merchant pages)
 */
export function buildStoreSearchUrl(store: StoreName, productName: string): string {
  const q = encodeURIComponent(productName.trim());
  switch (store) {
    case 'Amazon':
      return `https://www.amazon.com/s?k=${q}`;
    case 'Best Buy':
      return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
    case 'Walmart':
      return `https://www.walmart.com/search?q=${q}`;
    case 'Target':
      return `https://www.target.com/s?searchTerm=${q}`;
  }
}

export function generateStoreOffersForPrice(
  productName: string,
  basePrice: number,
  seedId: string
): StoreOffer[] {
  const safeBase = Math.max(15, Math.round(basePrice));
  return [
    {
      id: `${seedId}-amazon`,
      store: 'Amazon',
      price: Math.round(safeBase * 0.96),
      shippingCost: 0,
      deliveryDays: 1,
      deliveryEstimate: 'Next-Day Prime',
      inStock: true,
      stockCount: 14,
      sellerName: 'Amazon.com',
      rating: 4.9,
      reviewCount: 412,
      url: buildStoreSearchUrl('Amazon', productName),
    },
    {
      id: `${seedId}-walmart`,
      store: 'Walmart',
      price: Math.round(safeBase * 0.99),
      shippingCost: 0,
      deliveryDays: 2,
      deliveryEstimate: '2-Day Shipping',
      inStock: true,
      stockCount: 9,
      sellerName: 'Walmart Official',
      rating: 4.7,
      reviewCount: 286,
      url: buildStoreSearchUrl('Walmart', productName),
    },
    {
      id: `${seedId}-bestbuy`,
      store: 'Best Buy',
      price: safeBase,
      shippingCost: 0,
      deliveryDays: 1,
      deliveryEstimate: 'Same-Day Pickup',
      inStock: true,
      stockCount: 8,
      sellerName: 'Best Buy',
      rating: 4.8,
      reviewCount: 318,
      url: buildStoreSearchUrl('Best Buy', productName),
    },
    {
      id: `${seedId}-target`,
      store: 'Target',
      price: Math.round(safeBase * 1.03),
      shippingCost: 6,
      deliveryDays: 3,
      deliveryEstimate: '2–3 Days',
      inStock: true,
      stockCount: 6,
      sellerName: 'Target',
      rating: 4.7,
      reviewCount: 164,
      url: buildStoreSearchUrl('Target', productName),
    },
  ];
}

export function generateBudgetAlternatives(
  productName: string,
  basePrice: number,
  seedId: string
): BudgetAlternative[] {
  const safeBase = Math.max(25, Math.round(basePrice));
  return [
    {
      id: `${seedId}-alt-1`,
      name: `${productName.split(' ').slice(0, 2).join(' ')} Essential Edition`,
      brand: 'Value Pick',
      price: Math.round(safeBase * 0.52),
      store: 'Amazon',
      reason: 'Best-rated budget alternative with similar build',
      url: buildStoreSearchUrl('Amazon', `${productName} budget alternative`),
    },
    {
      id: `${seedId}-alt-2`,
      name: `${productName.split(' ').slice(0, 2).join(' ')} Lite Series`,
      brand: 'Everyday',
      price: Math.round(safeBase * 0.65),
      store: 'Walmart',
      reason: 'Lower-cost alternative with free 2-day delivery',
      url: buildStoreSearchUrl('Walmart', `${productName} alternative`),
    },
  ];
}
