import { ReelCategory, StoreName, StoreOffer, VideoPost } from '../types/commerce';
import {
  buildStoreSearchUrl,
  canonicalizeProductTitle,
  formatUSD,
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
  getRetailersForCategory,
  validateRealisticPrice,
} from '../utils/pricing';
import { getYouTubeThumbnailUrl } from '../utils/youtube';
import { getDefaultPosterForCategory, inferCategoryFromFilename } from './videoFeedService';

export interface PersistedReelStore {
  name: string;
  price_usd: number;
  url: string;
  in_stock?: boolean;
}

export interface PersistedReelRecord {
  id: string;
  youtube_id: string;
  product_name: string;
  brand: string;
  category: ReelCategory;
  creator_name: string;
  description: string;
  price_usd: number;
  stores: PersistedReelStore[];
  created_at: string;
}

export interface PersistReelPayload {
  youtube_id: string;
  product_name: string;
  brand: string;
  category: ReelCategory;
  creator_name: string;
  description: string;
  price_usd: number;
  stores: PersistedReelStore[];
}

const PERSISTED_REELS_CACHE_KEY = 'comflu_global_reels_cache_v1';
const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

function normalizeCategory(raw: unknown, fallbackText: string): ReelCategory {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'tech' || s === 'teknoloji') return 'Tech';
  if (s === 'fashion' || s === 'moda') return 'Fashion';
  if (s === 'beauty' || s === 'güzellik' || s === 'guzellik') return 'Beauty';
  if (s === 'gadgets' || s === 'ev & yaşam' || s === 'ev & yasam') return 'Gadgets';
  return inferCategoryFromFilename(fallbackText);
}

function normalizeStoreName(raw: string, category: ReelCategory): StoreName {
  const lower = raw.toLowerCase();
  if (lower.includes('amazon')) return 'Amazon';
  if (lower.includes('best buy')) return 'Best Buy';
  if (lower.includes('sephora')) return 'Sephora';
  if (lower.includes('ulta')) return 'Ulta';
  if (lower.includes('nordstrom')) return 'Nordstrom';
  if (lower.includes('nike')) return 'Nike';
  if (lower.includes('apple')) return 'Apple Store';
  if (lower.includes('walmart')) return 'Walmart';
  if (lower.includes('target')) return 'Target';
  if (lower.includes('google store')) return 'Google Store';
  if (lower.includes('google')) return 'Google Shopping';
  if (lower.includes('dji')) return 'DJI Store';
  if (lower.includes('ebay')) return 'eBay';
  return getRetailersForCategory(category)[0] || 'Amazon';
}

export function loadLocalPersistedReelsCache(): PersistedReelRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PERSISTED_REELS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PersistedReelRecord =>
        Boolean(item) &&
        typeof item.youtube_id === 'string' &&
        YOUTUBE_ID_REGEX.test(item.youtube_id)
    );
  } catch {
    return [];
  }
}

export function saveLocalPersistedReelsCache(records: PersistedReelRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    const deduped: PersistedReelRecord[] = [];
    const seen = new Set<string>();
    for (const rec of records) {
      if (!rec?.youtube_id || !YOUTUBE_ID_REGEX.test(rec.youtube_id) || seen.has(rec.youtube_id)) {
        continue;
      }
      seen.add(rec.youtube_id);
      deduped.push(rec);
    }
    window.localStorage.setItem(PERSISTED_REELS_CACHE_KEY, JSON.stringify(deduped.slice(0, 120)));
  } catch {
    // Ignore storage quota issues
  }
}

export function removeLocalPersistedReelByYoutubeId(youtubeId?: string): void {
  if (!youtubeId) return;
  const current = loadLocalPersistedReelsCache();
  saveLocalPersistedReelsCache(current.filter((item) => item.youtube_id !== youtubeId));
}

function parsePersistedRecord(raw: unknown, idx = 0): PersistedReelRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const entry = raw as Record<string, unknown>;
  const youtubeId = String(entry.youtube_id ?? entry.youtubeId ?? '').trim();
  if (!YOUTUBE_ID_REGEX.test(youtubeId)) return null;

  const rawProduct = String(entry.product_name ?? entry.productName ?? entry.title ?? '').trim();
  const productName = canonicalizeProductTitle(rawProduct || 'Öne Çıkan Ürün');
  const category = normalizeCategory(entry.category, `${productName} ${rawProduct}`);
  const rawPrice = Number(entry.price_usd ?? entry.price ?? 0);
  const priceUsd = validateRealisticPrice(productName, category, rawPrice);
  const brand = String(entry.brand || productName.split(/\s+/)[0] || 'Comflu').trim();
  const creatorName = String(
    entry.creator_name ?? entry.channelName ?? 'Comflu İçerik Üreticisi'
  ).trim();
  const description = String(
    entry.description ??
      entry.caption ??
      `${productName} için doğrulanmış ABD mağazaları USD fiyat karşılaştırması.`
  ).trim();

  const rawStores = Array.isArray(entry.stores) ? entry.stores : [];
  const validStores: PersistedReelStore[] = [];
  for (const s of rawStores) {
    if (!s || typeof s !== 'object') continue;
    const obj = s as Record<string, unknown>;
    const name = String(obj.name ?? obj.store ?? '').trim();
    const url = String(obj.url ?? '').trim();
    const storePrice = validateRealisticPrice(
      productName,
      category,
      Number(obj.price_usd ?? obj.price ?? priceUsd)
    );
    if (!name || !url.startsWith('https://')) continue;
    validStores.push({
      name,
      price_usd: storePrice,
      url,
      in_stock: obj.in_stock !== false && obj.inStock !== false,
    });
  }

  return {
    id: String(entry.id || `kv-${youtubeId}-${idx}`),
    youtube_id: youtubeId,
    product_name: productName,
    brand,
    category,
    creator_name: creatorName,
    description,
    price_usd: priceUsd,
    stores: validStores,
    created_at: String(entry.created_at ?? entry.createdAt ?? new Date().toISOString()),
  };
}

export function persistedReelToVideoPost(record: PersistedReelRecord, idx = 0): VideoPost {
  const cleanName = canonicalizeProductTitle(record.product_name);
  const category = normalizeCategory(record.category, cleanName);
  const safePrice = validateRealisticPrice(cleanName, category, record.price_usd);
  const prodId = `prod-${record.id}`;
  const posterUrl =
    getYouTubeThumbnailUrl(record.youtube_id) || getDefaultPosterForCategory(category);
  const nowIso = record.created_at || new Date().toISOString();

  const allowedStores = getRetailersForCategory(category);
  const hasCategoryMatchedStores =
    record.stores.length >= 2 &&
    record.stores.every((s) => {
      const normalized = normalizeStoreName(s.name, category);
      // Reject obvious cross-category mismatches (e.g. Sephora for Tech or Best Buy for Beauty)
      if (category === 'Tech' && (normalized === 'Sephora' || normalized === 'Ulta')) return false;
      if (category === 'Beauty' && (normalized === 'Best Buy' || normalized === 'Apple Store')) {
        return false;
      }
      return true;
    });

  const offers: StoreOffer[] = hasCategoryMatchedStores
    ? record.stores.slice(0, 4).map((s, sIdx) => {
        const storeName = normalizeStoreName(s.name, category);
        const safeStorePrice = validateRealisticPrice(cleanName, category, s.price_usd);
        return {
          id: `${prodId}-${storeName.toLowerCase().replace(/\s+/g, '')}-${sIdx}`,
          store: storeName,
          price: safeStorePrice,
          currency: 'USD',
          shippingCost: 0,
          deliveryDays: sIdx <= 1 ? 2 : 3,
          deliveryEstimate: sIdx <= 1 ? 'Ücretsiz 2 Gün Kargo' : 'Ücretsiz 3 Gün Kargo',
          inStock: s.in_stock !== false,
          stockCount: 12,
          stockStatus: s.in_stock === false ? 'Out of Stock' : 'In Stock',
          sellerName: `${storeName} Doğrulanmış`,
          sellerTrustScore: Math.max(94, 98 - sIdx),
          rating: Number((4.9 - sIdx * 0.1).toFixed(1)),
          reviewCount: 460 + sIdx * 140,
          updatedAt: nowIso,
          url: s.url.startsWith('https://')
            ? s.url
            : buildStoreSearchUrl(storeName, cleanName),
        };
      })
    : generateStoreOffersForPrice(
        cleanName,
        safePrice,
        prodId,
        category,
        allowedStores[0],
        undefined,
        97,
        false
      );

  const alternatives = generateBudgetAlternatives(cleanName, safePrice, prodId, category);
  const lowestOffer = offers[0];

  return {
    id: record.id,
    title: cleanName,
    caption: record.description || `${cleanName} · doğrulanmış ABD mağazaları USD analizi`,
    category,
    channelName: record.creator_name || 'Comflu İçerik Üreticisi',
    creatorName: record.creator_name || 'Comflu İçerik Üreticisi',
    creatorHandle: `@${(record.creator_name || 'comflu')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toLowerCase() || 'comflu'}`,
    creatorVerified: true,
    youtubeId: record.youtube_id,
    posterUrl,
    duration: 24,
    viewsCount: 2400 + idx * 320,
    likesCount: 185 + idx * 24,
    createdAt: 'Yeni Eklendi',
    isUserCreated: true,
    isSyncedFromRemote: true,
    trustScoreLabel: '9.7/10',
    comments: [
      {
        id: `cmt-${record.id}-1`,
        author: 'Selin Demir',
        handle: '@selind',
        text: `${cleanName} için en iyi fiyat ${lowestOffer?.store || 'Amazon'} mağazasında ${formatUSD(
          lowestOffer?.price ?? safePrice
        )} olarak görünüyor.`,
        createdAt: 'Az önce',
        likes: 9,
      },
    ],
    taggedProducts: [
      {
        id: prodId,
        name: cleanName,
        brand: record.brand || cleanName.split(/\s+/)[0] || 'Comflu',
        variant: `Videoda: ${record.creator_name || 'Comflu İçerik Üreticisi'}`,
        category,
        description:
          record.description || `${cleanName} doğrulanmış ABD mağazaları USD fiyat karşılaştırması`,
        imageUrl: posterUrl,
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 24,
        confidence: 97.2,
        valueScore: 9.2,
        trustRating: 97,
        worthBreakdown: { quality: 9.3, value: 9.1, satisfaction: 9.2, trend: 9.1 },
        priceHistory30d: [
          Math.round(safePrice * 1.13),
          Math.round(safePrice * 1.1),
          Math.round(safePrice * 1.07),
          Math.round(safePrice * 1.04),
          Math.round(safePrice * 1.02),
          Math.round(safePrice),
        ],
        hotspot: { x: 26, y: 24, width: 48, height: 48 },
        specs: offers.map((o) => o.store),
        priceUpdatedAt: nowIso,
        offers,
        alternatives,
      },
    ],
  };
}

/**
 * Fetches globally persisted Reels from Cloudflare Pages KV (/api/reels)
 * and merges with the local optimistic cache, deduplicated by youtube_id.
 */
export async function fetchGlobalPersistedReels(): Promise<VideoPost[]> {
  const localRecords = loadLocalPersistedReelsCache();
  let remoteRecords: PersistedReelRecord[] = [];

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch('/api/reels', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (response.ok) {
        const json = await response.json();
        const rawList = Array.isArray(json)
          ? json
          : Array.isArray(json?.reels)
          ? json.reels
          : Array.isArray(json?.items)
          ? json.items
          : [];

        remoteRecords = rawList
          .map((item: unknown, idx: number) => parsePersistedRecord(item, idx))
          .filter((item): item is PersistedReelRecord => item !== null);
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  } catch {
    // Graceful offline / local fallback
  }

  const merged: PersistedReelRecord[] = [];
  const seenYt = new Set<string>();
  for (const rec of [...remoteRecords, ...localRecords]) {
    if (seenYt.has(rec.youtube_id)) continue;
    seenYt.add(rec.youtube_id);
    merged.push(rec);
  }

  if (remoteRecords.length > 0) {
    saveLocalPersistedReelsCache(merged);
  }

  return merged.map((rec, idx) => persistedReelToVideoPost(rec, idx));
}

/**
 * Persists a newly published Creator Studio Reel globally to Cloudflare KV via POST /api/reels
 * while also saving optimistically in localStorage cache for immediate availability.
 */
export async function persistReelGlobally(
  payload: PersistReelPayload
): Promise<{ savedRemotely: boolean; record: PersistedReelRecord }> {
  const cleanName = canonicalizeProductTitle(payload.product_name);
  const validatedPrice = validateRealisticPrice(cleanName, payload.category, payload.price_usd);

  const normalizedStores: PersistedReelStore[] =
    payload.stores.length > 0
      ? payload.stores.map((s) => ({
          name: s.name,
          price_usd: validateRealisticPrice(cleanName, payload.category, s.price_usd),
          url: s.url,
          in_stock: s.in_stock !== false,
        }))
      : generateStoreOffersForPrice(cleanName, validatedPrice, `kv-${payload.youtube_id}`, payload.category).map(
          (offer) => ({
            name: offer.store,
            price_usd: offer.price,
            url: offer.url,
            in_stock: offer.inStock,
          })
        );

  const optimisticRecord: PersistedReelRecord = {
    id: `kv-${payload.youtube_id}-${Date.now().toString(36)}`,
    youtube_id: payload.youtube_id,
    product_name: cleanName,
    brand: payload.brand || cleanName.split(/\s+/)[0] || 'Comflu',
    category: payload.category,
    creator_name: payload.creator_name || 'Comflu İçerik Üreticisi',
    description:
      payload.description || `${cleanName} için doğrulanmış ABD mağazaları USD fiyat karşılaştırması.`,
    price_usd: validatedPrice,
    stores: normalizedStores,
    created_at: new Date().toISOString(),
  };

  // Save optimistic local copy immediately so refresh never loses it even offline
  const existingLocal = loadLocalPersistedReelsCache();
  saveLocalPersistedReelsCache([
    optimisticRecord,
    ...existingLocal.filter((r) => r.youtube_id !== optimisticRecord.youtube_id),
  ]);

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch('/api/reels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          youtube_id: optimisticRecord.youtube_id,
          product_name: optimisticRecord.product_name,
          brand: optimisticRecord.brand,
          category: optimisticRecord.category,
          creator_name: optimisticRecord.creator_name,
          description: optimisticRecord.description,
          price_usd: optimisticRecord.price_usd,
          stores: optimisticRecord.stores,
        }),
      });

      if (response.ok) {
        const savedJson = await response.json();
        const savedRemotely = savedJson?.persisted === 'cloud';
        const parsedSaved = parsePersistedRecord(savedJson?.reel || savedJson, 0);
        if (parsedSaved) {
          const updatedCache = loadLocalPersistedReelsCache();
          saveLocalPersistedReelsCache([
            parsedSaved,
            ...updatedCache.filter((r) => r.youtube_id !== parsedSaved.youtube_id),
          ]);
          return { savedRemotely, record: parsedSaved };
        }
        return { savedRemotely, record: optimisticRecord };
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  } catch {
    // Offline/static fallback: optimistic local cache already saved
  }

  return { savedRemotely: false, record: optimisticRecord };
}
