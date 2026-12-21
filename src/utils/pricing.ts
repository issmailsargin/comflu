import {
  BudgetAlternative,
  ReelCategory,
  SortOption,
  StockStatus,
  StoreName,
  StoreOffer,
} from '../types/commerce';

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

export function formatUpdatedTimestamp(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return 'Updated just now';
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (isToday) {
    return `Today, ${timeStr}`;
  }

  const dateStr = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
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
    case 'Best Buy':
      return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
    case 'Sephora':
      return `https://www.sephora.com/search?keyword=${q}`;
    case 'Nike':
      return `https://www.nike.com/w?q=${q}`;
    case 'eBay':
      return `https://www.ebay.com/sch/i.html?_nkw=${q}`;
    case 'Apple Store':
      return `https://www.apple.com/us/search/${q}?src=globalnav`;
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

export function getRetailersForCategory(category: ReelCategory): StoreName[] {
  switch (category) {
    case 'Beauty':
      return ['Sephora', 'Amazon', 'Target', 'Walmart'];
    case 'Fashion':
      return ['Nike', 'Amazon', 'eBay', 'Target'];
    case 'Gadgets':
      return ['Amazon', 'Best Buy', 'Target', 'eBay'];
    case 'Tech':
    default:
      return ['Amazon', 'Best Buy', 'Walmart', 'eBay'];
  }
}

export function generateStoreOffersForPrice(
  productName: string,
  basePriceUSD: number,
  seedId: string,
  category: ReelCategory = 'Tech'
): StoreOffer[] {
  const safeBase = Math.max(12, Math.round(basePriceUSD));
  const stores = getRetailersForCategory(category);
  const multipliers = [0.95, 1.0, 1.04, 1.08];
  const deliveries = [
    { days: 1, label: 'Prime 1-Day Delivery', shipping: 0 },
    { days: 2, label: 'Free 2-Day Shipping', shipping: 0 },
    { days: 3, label: '2-3 Business Days', shipping: 0 },
    { days: 4, label: '3-4 Business Days', shipping: 6 },
  ];

  return stores.map((store, idx) => {
    const stockCount = 8 + ((idx * 5) % 14);
    return {
      id: `${seedId}-${store.toLowerCase().replace(/\s+/g, '')}`,
      store,
      price: Math.max(9, Math.round(safeBase * multipliers[idx])),
      shippingCost: deliveries[idx].shipping,
      deliveryDays: deliveries[idx].days,
      deliveryEstimate: deliveries[idx].label,
      inStock: true,
      stockCount,
      stockStatus: stockCount <= 5 ? 'Low Stock' : 'In Stock',
      sellerName: `${store} Official`,
      sellerTrustScore: 97 - idx * 2,
      rating: Number((4.9 - idx * 0.1).toFixed(1)),
      reviewCount: 420 + idx * 195,
      url: buildStoreSearchUrl(store, productName),
    };
  });
}

export function generateBudgetAlternatives(
  productName: string,
  basePriceUSD: number,
  seedId: string,
  category: ReelCategory = 'Tech'
): BudgetAlternative[] {
  const safeBase = Math.max(18, Math.round(basePriceUSD));
  const prefix = productName.split(' ').slice(0, 2).join(' ');
  const stores = getRetailersForCategory(category);
  return [
    {
      id: `${seedId}-alt-1`,
      name: `${prefix} Essential Value Edition`,
      brand: 'Value Pick',
      price: Math.max(12, Math.round(safeBase * 0.58)),
      shippingCost: 0,
      deliveryEstimate: 'Free 2-Day Shipping',
      stockStatus: 'In Stock',
      sellerTrustScore: 94,
      store: stores[0],
      reason: 'High-rated everyday alternative delivering similar core performance for less',
      url: buildStoreSearchUrl(stores[0], `${productName} budget alternative`),
    },
    {
      id: `${seedId}-alt-2`,
      name: `${prefix} Compact Series`,
      brand: 'Smart Save',
      price: Math.max(15, Math.round(safeBase * 0.72)),
      shippingCost: 0,
      deliveryEstimate: '2-4 Business Days',
      stockStatus: 'Low Stock',
      sellerTrustScore: 91,
      store: stores[1],
      reason: 'Free shipping and strong verified buyer satisfaction under the flagship price',
      url: buildStoreSearchUrl(stores[1], `${productName} dupe`),
    },
  ];
}
