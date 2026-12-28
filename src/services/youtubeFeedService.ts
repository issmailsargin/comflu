import {
  CANONICAL_PRODUCT_SPECS,
  CanonicalProductSpec,
  buildCuratedVerifiedShorts,
  findCanonicalProductSpec,
  validateProductPrice,
} from '../data/productCatalog';
import { ReelCategory, VerifiedShortItem, VideoPost } from '../types/commerce';
import {
  formatUSD,
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
  parsePriceString,
  parseTrustScoreOutOf10,
} from '../utils/pricing';
import { fetchYouTubeOEmbedMeta, getYouTubeThumbnailUrl } from '../utils/youtube';

const BROKEN_VIDEOS_STORAGE_KEY = 'comflu_broken_yt_ids_v1';
const LIVE_FEED_CACHE_KEY = 'comflu_live_yt_feed_cache_v1';
const LIVE_FEED_CACHE_TTL_MS = 1000 * 60 * 30; // 30 min cache to protect API quota

const CATEGORY_ORDER: ReelCategory[] = ['Tech', 'Fashion', 'Beauty', 'Gadgets'];

const CATEGORY_LIVE_QUERIES: Record<ReelCategory, string[]> = {
  Tech: [
    'Sony WH-1000XM5 Apple AirPods Pro 2 iPhone 16 MacBook Pro review unboxing',
    'Samsung Galaxy S24 Ultra Bose QuietComfort Ultra Pixel 9 Pro Steam Deck OLED review',
  ],
  Fashion: [
    'Nike Air Force 1 Adidas Samba New Balance 9060 Nike Pegasus 41 on feet review',
    'On Cloud 5 Hoka Clifton 9 Birkenstock Boston Lululemon Belt Bag review',
  ],
  Beauty: [
    'Dyson Airwrap Rare Beauty Soft Pinch Blush Summer Fridays Lip Butter review',
    'Rhode Peptide Lip Laneige Lip Mask Sol de Janeiro 62 COSRX Snail Mucin review',
  ],
  Gadgets: [
    'DJI Osmo Pocket 3 Breville Barista Express Stanley Quencher Ninja Creami review',
    'Anker MagGo Qi2 Kindle Paperwhite Dyson V15 Detect Fellow Stagg EKG review',
  ],
};

// In-memory + sessionStorage broken video tracker so embed-blocked IDs are never shown again
const brokenYouTubeIds = new Set<string>();
const oEmbedVerificationCache = new Map<string, boolean>();

function hydrateBrokenIds(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(BROKEN_VIDEOS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      parsed.forEach((id) => {
        if (typeof id === 'string' && id.length === 11) {
          brokenYouTubeIds.add(id);
        }
      });
    }
  } catch {
    // Ignore storage errors
  }
}

hydrateBrokenIds();

export function markYouTubeVideoBroken(youtubeId: string): void {
  if (!youtubeId || youtubeId.length !== 11) return;
  brokenYouTubeIds.add(youtubeId);
  oEmbedVerificationCache.set(youtubeId, false);
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(
        BROKEN_VIDEOS_STORAGE_KEY,
        JSON.stringify(Array.from(brokenYouTubeIds))
      );
    } catch {
      // Ignore storage errors
    }
  }
}

export function isYouTubeVideoBroken(youtubeId?: string): boolean {
  if (!youtubeId) return false;
  return brokenYouTubeIds.has(youtubeId);
}

/**
 * Lightweight oEmbed pre-check so unavailable/private/embed-blocked videos
 * can be detected and skipped cleanly before displaying an error screen.
 */
export async function verifyYouTubeEmbeddable(
  youtubeId: string,
  timeoutMs = 1800
): Promise<boolean> {
  if (!youtubeId || youtubeId.length !== 11) return false;
  if (brokenYouTubeIds.has(youtubeId)) return false;
  if (oEmbedVerificationCache.has(youtubeId)) {
    return oEmbedVerificationCache.get(youtubeId) === true;
  }

  try {
    const meta = await fetchYouTubeOEmbedMeta(youtubeId, timeoutMs);
    const ok = Boolean(meta && meta.title);
    oEmbedVerificationCache.set(youtubeId, ok);
    if (!ok) {
      markYouTubeVideoBroken(youtubeId);
    }
    return ok;
  } catch {
    // Do not block playback on transient network/CORS failures
    return true;
  }
}

/**
 * Maps any YouTube Short item (curated or fetched via YouTube Data API v3)
 * into a fully normalized Comflu VideoPost with strict 1-to-1 product matching
 * and validated US retail USD ($) pricing.
 */
export function buildVideoPostFromShortItem(item: VerifiedShortItem, idx = 0): VideoPost {
  const matchedSpec = findCanonicalProductSpec(item.productTag || item.title);
  const cleanProductName = matchedSpec?.canonicalName || item.productTag || item.title;
  const resolvedCategory: ReelCategory = matchedSpec?.category || item.category;
  const rawPrice = parsePriceString(item.exactPrice);
  const exactNum = validateProductPrice(
    matchedSpec?.key || cleanProductName,
    rawPrice,
    resolvedCategory
  );
  const similarNum =
    matchedSpec?.similarUSD ??
    Math.min(
      Math.max(14, parsePriceString(item.similarPrice)),
      Math.max(14, Math.round(exactNum * 0.7))
    );
  const trustPct = Math.min(99, Math.max(94, parseTrustScoreOutOf10(item.trustScore)));
  const brand = matchedSpec?.brand || cleanProductName.split(/\s+/)[0] || 'Comflu';
  const primaryStore = matchedSpec?.primaryStore || item.store || 'Amazon';
  const prodId = `prod-${item.id}`;
  const nowIso = new Date().toISOString();
  const resolvedPoster =
    item.posterUrl ||
    (item.youtubeId ? getYouTubeThumbnailUrl(item.youtubeId) : '');

  const offers = generateStoreOffersForPrice(
    cleanProductName,
    exactNum,
    prodId,
    resolvedCategory,
    primaryStore,
    undefined,
    trustPct,
    false
  );

  const alternatives = generateBudgetAlternatives(
    cleanProductName,
    exactNum,
    prodId,
    resolvedCategory,
    similarNum
  );

  const valueScore = Number(Math.min(9.8, Math.max(8.5, trustPct / 10.6)).toFixed(1));
  const captionTR = matchedSpec?.captionTR || item.caption;

  return {
    id: item.id,
    title: cleanProductName,
    caption: captionTR,
    category: resolvedCategory,
    channelName: item.channelName,
    creatorName: item.channelName,
    creatorHandle: `@${item.channelName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'comflu'}`,
    creatorVerified: true,
    youtubeId: item.youtubeId,
    videoUrl: item.mp4Url,
    posterUrl: resolvedPoster,
    duration: 24,
    viewsCount: 94000 + idx * 14500,
    likesCount: 4400 + idx * 620,
    createdAt: `${(idx % 12) + 1} sa önce`,
    trustScoreLabel: item.trustScore,
    comments: [
      {
        id: `cmt-${item.id}-1`,
        author: 'Selin Demir',
        handle: '@selind',
        text: `${cleanProductName} fiyatını Comflu ile kontrol ettim — ${primaryStore} üzerinde ${formatUSD(
          exactNum
        )} ile en iyi teklif çıktı.`,
        createdAt: '1 sa önce',
        likes: 16 + (idx % 15) * 2,
      },
    ],
    taggedProducts: [
      {
        id: prodId,
        name: cleanProductName,
        brand,
        variant: `Videoda: ${item.channelName}`,
        category: resolvedCategory,
        description: captionTR,
        imageUrl: resolvedPoster,
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 24,
        confidence: 96.8,
        valueScore,
        trustRating: trustPct,
        worthBreakdown: {
          quality: Number(Math.min(9.9, valueScore + 0.2).toFixed(1)),
          value: Number(Math.max(8.3, valueScore - 0.1).toFixed(1)),
          satisfaction: Number(Math.min(9.8, valueScore + 0.1).toFixed(1)),
          trend: 9.1,
        },
        priceHistory30d: [
          Math.round(exactNum * 1.14),
          Math.round(exactNum * 1.1),
          Math.round(exactNum * 1.07),
          Math.round(exactNum * 1.04),
          Math.round(exactNum * 1.02),
          Math.round(exactNum),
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
 * Returns the zero-config Verified Curated Fallback feed (only real embeddable YouTube IDs),
 * excluding any video flagged broken in the current session.
 */
export function getCuratedFallbackPosts(): VideoPost[] {
  return buildCuratedVerifiedShorts()
    .filter((item) => !isYouTubeVideoBroken(item.youtubeId))
    .map((item, idx) => buildVideoPostFromShortItem(item, idx));
}

function getYouTubeApiKey(): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return String(env?.VITE_YOUTUBE_API_KEY || '').trim();
  } catch {
    return '';
  }
}

interface CachedLiveFeed {
  savedAt: number;
  items: VerifiedShortItem[];
}

function loadCachedLiveShorts(): VerifiedShortItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(LIVE_FEED_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLiveFeed;
    if (
      !parsed ||
      !Array.isArray(parsed.items) ||
      Date.now() - Number(parsed.savedAt || 0) > LIVE_FEED_CACHE_TTL_MS
    ) {
      return null;
    }
    return parsed.items;
  } catch {
    return null;
  }
}

function saveCachedLiveShorts(items: VerifiedShortItem[]): void {
  if (typeof window === 'undefined' || items.length === 0) return;
  try {
    const payload: CachedLiveFeed = { savedAt: Date.now(), items };
    window.sessionStorage.setItem(LIVE_FEED_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota issues
  }
}

function matchYouTubeItemToProductSpec(
  rawTitle: string,
  rawDescription: string,
  category: ReelCategory
): CanonicalProductSpec | null {
  const combined = `${rawTitle} ${rawDescription}`;
  const exact = findCanonicalProductSpec(combined);
  if (exact) return exact;

  // Fallback fuzzy brand + keyword matching strictly within the same category
  const lower = combined.toLowerCase();
  const categorySpecs = CANONICAL_PRODUCT_SPECS.filter((s) => s.category === category);
  for (const spec of categorySpecs) {
    const tokens = spec.canonicalName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    const hits = tokens.filter((t) => lower.includes(t)).length;
    if (hits >= Math.min(2, tokens.length)) {
      return spec;
    }
  }
  return null;
}

async function fetchCategoryShortsFromYouTubeApi(
  apiKey: string,
  category: ReelCategory,
  maxPerCategory = 25
): Promise<VerifiedShortItem[]> {
  const queries = CATEGORY_LIVE_QUERIES[category];
  const collected: VerifiedShortItem[] = [];
  const seenIds = new Set<string>();

  for (const query of queries) {
    if (collected.length >= maxPerCategory) break;
    const needed = Math.min(25, maxPerCategory - collected.length);
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      videoDuration: 'short',
      videoEmbeddable: 'true',
      safeSearch: 'moderate',
      relevanceLanguage: 'en',
      maxResults: String(needed),
      q: `${query} #shorts`,
      key: apiKey,
    });

    try {
      const resp = await fetch(`https://www.googleapis.com/youtube/v3/search?${params.toString()}`);
      if (!resp.ok) continue;
      const json = await resp.json();
      const rawItems = Array.isArray(json?.items) ? json.items : [];

      for (const entry of rawItems) {
        const videoId = String(entry?.id?.videoId || '').trim();
        if (!videoId || videoId.length !== 11 || seenIds.has(videoId) || isYouTubeVideoBroken(videoId)) {
          continue;
        }
        const rawTitle = String(entry?.snippet?.title || '');
        const rawDesc = String(entry?.snippet?.description || '');
        const channelTitle = String(entry?.snippet?.channelTitle || 'Comflu Keşif').trim();

        // Enforce strict 1-to-1 product accuracy: only include videos that map cleanly to a known real product
        const spec = matchYouTubeItemToProductSpec(rawTitle, rawDesc, category);
        if (!spec) continue;

        seenIds.add(videoId);
        const validatedUSD = validateProductPrice(spec.key, spec.typicalUSD, spec.category);

        collected.push({
          id: `yt-live-${videoId}`,
          youtubeId: videoId,
          posterUrl: getYouTubeThumbnailUrl(videoId),
          channelName: channelTitle,
          title: spec.canonicalName,
          caption: spec.captionTR,
          category: spec.category,
          productTag: spec.canonicalName,
          exactPrice: `$${validatedUSD}`,
          similarPrice: `$${spec.similarUSD}`,
          store: spec.primaryStore,
          trustScore: '9.6/10',
        });

        if (collected.length >= maxPerCategory) break;
      }
    } catch {
      // Fail gracefully per query so curated fallback stays intact
    }
  }

  return collected;
}

/**
 * Interleaves items across categories (Tech -> Beauty -> Fashion -> Gadgets)
 * so the "Tümü" discovery feed feels dynamic and balanced.
 */
function interleaveByCategory(items: VerifiedShortItem[]): VerifiedShortItem[] {
  const buckets: Record<ReelCategory, VerifiedShortItem[]> = {
    Tech: [],
    Fashion: [],
    Beauty: [],
    Gadgets: [],
  };
  for (const item of items) {
    buckets[item.category].push(item);
  }
  const result: VerifiedShortItem[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const cat of CATEGORY_ORDER) {
      const next = buckets[cat].shift();
      if (next) {
        result.push(next);
        added = true;
      }
    }
  }
  return result;
}

export interface ScalableYouTubeFeedResult {
  posts: VideoPost[];
  mode: 'live-api' | 'curated-fallback';
  liveCount: number;
}

/**
 * Scalable 100+ Video Engine:
 * - Live Mode (VITE_YOUTUBE_API_KEY configured): fetches 25+ embeddable Shorts per category
 *   (100+ total capacity) mapped strictly 1-to-1 to canonical real US retail products.
 * - Curated Fallback Mode (zero-config default): serves ONLY verified real embeddable YouTube IDs.
 * Always deduplicates by youtubeId and filters out broken/embed-blocked IDs.
 */
export async function fetchScalableYouTubeFeed(): Promise<ScalableYouTubeFeedResult> {
  const curatedShorts = buildCuratedVerifiedShorts().filter(
    (item) => !isYouTubeVideoBroken(item.youtubeId)
  );
  const apiKey = getYouTubeApiKey();

  if (!apiKey) {
    return {
      posts: curatedShorts.map((item, idx) => buildVideoPostFromShortItem(item, idx)),
      mode: 'curated-fallback',
      liveCount: 0,
    };
  }

  let liveShorts = loadCachedLiveShorts();
  if (!liveShorts) {
    const perCategoryLists = await Promise.all(
      CATEGORY_ORDER.map((cat) => fetchCategoryShortsFromYouTubeApi(apiKey, cat, 25))
    );
    liveShorts = interleaveByCategory(perCategoryLists.flat());
    if (liveShorts.length > 0) {
      saveCachedLiveShorts(liveShorts);
    }
  }

  const seenYtIds = new Set<string>();
  const mergedShorts: VerifiedShortItem[] = [];

  for (const item of [...curatedShorts, ...(liveShorts || [])]) {
    if (item.youtubeId) {
      if (seenYtIds.has(item.youtubeId) || isYouTubeVideoBroken(item.youtubeId)) continue;
      seenYtIds.add(item.youtubeId);
    }
    mergedShorts.push(item);
  }

  return {
    posts: mergedShorts.map((item, idx) => buildVideoPostFromShortItem(item, idx)),
    mode: liveShorts && liveShorts.length > 0 ? 'live-api' : 'curated-fallback',
    liveCount: liveShorts?.length || 0,
  };
}
