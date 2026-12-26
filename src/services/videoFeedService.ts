import { VERIFIED_SHORTS_FEED } from '../data/realVideoFeed';
import { MEDIA_ASSETS } from '../data/mediaAssets';
import {
  CreatorPublishedVideo,
  ReelCategory,
  StoreName,
  VerifiedShortItem,
  VideoPost,
} from '../types/commerce';
import {
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
  parsePriceString,
  parseTrustScoreOutOf10,
} from '../utils/pricing';
import { getYouTubeThumbnailUrl } from '../utils/youtube';

export const CREATOR_VIDEOS_STORAGE_KEY = 'comflu_creator_videos_v2';

/**
 * Optional local Vite MP4 bundle loader if .mp4 files are dropped in `src/assets/reels/`.
 */
const LOCAL_MP4_MODULES = import.meta.glob<string>('../assets/reels/*.mp4', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function inferCategoryFromFilename(rawText: string): ReelCategory {
  const lower = rawText.toLowerCase();
  if (
    /\b(beauty|skin|skincare|serum|cream|makeup|lipstick|lip|balm|mascara|perfume|fragrance|hair|airwrap|supersonic|styler|cleanser|lotion|cosmetic|glow|spf|sephora|rhode|rare)\b/.test(
      lower
    )
  ) {
    return 'Beauty';
  }
  if (
    /\b(fashion|shoe|shoes|sneaker|sneakers|nike|adidas|jordan|jacket|coat|hoodie|shirt|dress|jeans|denim|bag|handbag|tote|sunglass|watch|jewelry|apparel|outfit|boot|boots|running)\b/.test(
      lower
    )
  ) {
    return 'Fashion';
  }
  if (
    /\b(tech|phone|iphone|samsung|pixel|laptop|macbook|ipad|tablet|headphone|headphones|earbud|earbuds|airpod|airpods|sony|bose|ssd|keyboard|mouse|monitor|speaker|audio|gaming|console)\b/.test(
      lower
    )
  ) {
    return 'Tech';
  }
  return 'Gadgets';
}

export function getDefaultPosterForCategory(category: ReelCategory): string {
  switch (category) {
    case 'Beauty':
      return MEDIA_ASSETS.cosmeticsLight;
    case 'Fashion':
      return MEDIA_ASSETS.fashionLight;
    case 'Tech':
      return MEDIA_ASSETS.studioHeadphones;
    case 'Gadgets':
    default:
      return MEDIA_ASSETS.deskArchitect;
  }
}

export function getDefaultPriceForCategory(category: ReelCategory, seed = 0): number {
  switch (category) {
    case 'Beauty':
      return 38 + (seed % 3) * 12;
    case 'Fashion':
      return 98 + (seed % 3) * 24;
    case 'Tech':
      return 169 + (seed % 3) * 45;
    case 'Gadgets':
    default:
      return 64 + (seed % 3) * 25;
  }
}

export function cleanProductTitle(rawTitle: string): string {
  return rawTitle
    .replace(/#shorts?/gi, '')
    .replace(/#viral\w*/gi, '')
    .replace(/#unboxing\w*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseFilenameToProductMeta(filePathOrName: string): {
  productName: string;
  caption: string;
  category: ReelCategory;
} {
  const baseName =
    filePathOrName
      .split('/')
      .pop()
      ?.replace(/\.mp4(\?.*)?$/i, '') || 'Featured Product';

  const cleaned = baseName
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      if (/^[A-Z0-9]{2,}$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    });

  const productName = words.join(' ') || 'Featured Product';
  const category = inferCategoryFromFilename(cleaned);
  const caption = `Live look at ${productName} with verified Amazon, Best Buy, and Walmart pricing.`;

  return { productName, caption, category };
}

export function buildAutoImportedReelPosts(): VideoPost[] {
  const entries = Object.entries(LOCAL_MP4_MODULES);
  if (entries.length === 0) return [];

  return entries.map(([filePath, resolvedUrl], idx) => {
    const { productName, caption, category } = parseFilenameToProductMeta(filePath);
    const id = `local-reel-${idx + 1}`;
    const prodId = `prod-${id}`;
    const basePrice = getDefaultPriceForCategory(category, idx);
    const posterUrl = getDefaultPosterForCategory(category);
    const brand = productName.split(/\s+/)[0] || 'Featured';
    const nowIso = new Date().toISOString();

    const offers = generateStoreOffersForPrice(
      productName,
      basePrice,
      prodId,
      category,
      'Amazon',
      undefined,
      96,
      false
    );

    const alternatives = generateBudgetAlternatives(productName, basePrice, prodId, category);

    return {
      id,
      title: productName,
      caption,
      category,
      channelName: 'Comflu Reels',
      creatorName: 'Comflu Reels',
      creatorHandle: '@comflu',
      creatorVerified: true,
      videoUrl: resolvedUrl,
      posterUrl,
      duration: 24,
      viewsCount: 24800 + idx * 9100,
      likesCount: 1840 + idx * 420,
      createdAt: 'Local MP4',
      isAutoImportedReel: true,
      trustScoreLabel: '9.6/10',
      comments: [
        {
          id: `cmt-${id}-1`,
          author: 'Alex Morgan',
          handle: '@alexm',
          text: `Compared ${productName} across Amazon, Best Buy, and Walmart — saved $${Math.round(
            basePrice * 0.09
          )}.`,
          createdAt: 'Just now',
          likes: 14 + idx,
        },
      ],
      taggedProducts: [
        {
          id: prodId,
          name: productName,
          brand,
          variant: `${category} · Verified Video`,
          category,
          description: caption,
          imageUrl: posterUrl,
          focalPoint: '50% 50%',
          startTime: 0,
          endTime: 24,
          confidence: 96.5,
          valueScore: 9.0,
          trustRating: 96,
          worthBreakdown: { quality: 9.1, value: 9.0, satisfaction: 9.2, trend: 8.9 },
          priceHistory30d: [
            Math.round(basePrice * 1.18),
            Math.round(basePrice * 1.14),
            Math.round(basePrice * 1.11),
            Math.round(basePrice * 1.07),
            Math.round(basePrice * 1.03),
            basePrice,
          ],
          hotspot: { x: 26, y: 24, width: 48, height: 48 },
          specs: offers.map((o) => o.store),
          priceUpdatedAt: nowIso,
          offers,
          alternatives,
        },
      ],
    };
  });
}

export function loadCreatorPublishedVideos(): CreatorPublishedVideo[] {
  try {
    const raw = localStorage.getItem(CREATOR_VIDEOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item: CreatorPublishedVideo) => {
      const hasYouTube = typeof item?.youtubeId === 'string' && item.youtubeId.length === 11;
      const hasValidVideo =
        typeof item?.videoUrl === 'string' &&
        item.videoUrl.length > 0 &&
        !item.videoUrl.startsWith('blob:');
      return hasYouTube || hasValidVideo;
    });
  } catch {
    return [];
  }
}

export function saveCreatorPublishedVideos(items: CreatorPublishedVideo[]): void {
  try {
    const persistable = items.filter((item) => {
      const hasYouTube = typeof item.youtubeId === 'string' && item.youtubeId.length === 11;
      const hasValidVideo =
        typeof item.videoUrl === 'string' &&
        item.videoUrl.length > 0 &&
        !item.videoUrl.startsWith('blob:');
      return hasYouTube || hasValidVideo;
    });
    localStorage.setItem(CREATOR_VIDEOS_STORAGE_KEY, JSON.stringify(persistable));
  } catch {
    // Ignore storage quota issues
  }
}

export function verifiedShortToVideoPost(item: VerifiedShortItem, idx = 0): VideoPost {
  const exactNum = parsePriceString(item.exactPrice);
  const similarNum = parsePriceString(item.similarPrice);
  const trustPct = Math.min(99, Math.max(94, parseTrustScoreOutOf10(item.trustScore)));
  const brand = item.productTag.split(/\s+/)[0] || 'Featured';
  const prodId = `prod-${item.id}`;
  const nowIso = new Date().toISOString();
  const resolvedPoster =
    item.posterUrl || (item.youtubeId ? getYouTubeThumbnailUrl(item.youtubeId) : getDefaultPosterForCategory(item.category));

  const offers = generateStoreOffersForPrice(
    item.productTag,
    exactNum,
    prodId,
    item.category,
    item.store,
    undefined,
    trustPct,
    false
  );

  const alternatives = generateBudgetAlternatives(
    item.productTag,
    exactNum,
    prodId,
    item.category,
    similarNum
  );

  const valueScore = Number(Math.min(9.8, Math.max(8.4, trustPct / 10.6)).toFixed(1));

  return {
    id: item.id,
    title: item.title,
    caption: item.caption,
    category: item.category,
    channelName: item.channelName,
    creatorName: item.channelName,
    creatorHandle: `@${item.channelName.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`,
    creatorVerified: true,
    youtubeId: item.youtubeId,
    videoUrl: item.mp4Url,
    posterUrl: resolvedPoster,
    duration: 24,
    viewsCount: 94000 + idx * 18500,
    likesCount: 4400 + idx * 820,
    createdAt: `${idx + 1}h ago`,
    trustScoreLabel: item.trustScore,
    comments: [
      {
        id: `cmt-${item.id}-1`,
        author: 'Alex Morgan',
        handle: '@alexm',
        text: `Checked ${item.productTag} via Comflu — ${item.store} had it at ${item.exactPrice}.`,
        createdAt: '1h ago',
        likes: 16 + idx * 2,
      },
    ],
    taggedProducts: [
      {
        id: prodId,
        name: item.productTag,
        brand,
        variant: `Featured on ${item.channelName}`,
        category: item.category,
        description: item.caption,
        imageUrl: resolvedPoster,
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 24,
        confidence: 96.4,
        valueScore,
        trustRating: trustPct,
        worthBreakdown: {
          quality: Number(Math.min(9.9, valueScore + 0.2).toFixed(1)),
          value: Number(Math.max(8.2, valueScore - 0.1).toFixed(1)),
          satisfaction: Number(Math.min(9.8, valueScore + 0.1).toFixed(1)),
          trend: 9.0,
        },
        priceHistory30d: [
          Math.round(exactNum * 1.18),
          Math.round(exactNum * 1.15),
          Math.round(exactNum * 1.11),
          Math.round(exactNum * 1.06),
          Math.round(exactNum * 1.03),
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

export const fallbackItemToVideoPost = verifiedShortToVideoPost;

export function creatorItemToVideoPost(item: CreatorPublishedVideo): VideoPost {
  const prodId = `prod-${item.id}`;
  const brand = item.productName.split(/\s+/)[0] || 'Creator Pick';
  const nowIso = item.createdAt || new Date().toISOString();
  const posterUrl =
    item.posterUrl ||
    (item.youtubeId
      ? getYouTubeThumbnailUrl(item.youtubeId)
      : getDefaultPosterForCategory(item.category));

  const offers = generateStoreOffersForPrice(
    item.productName,
    item.price,
    prodId,
    item.category,
    item.store,
    item.storeUrl,
    95,
    item.isAffiliateSponsored
  );

  const alternatives = generateBudgetAlternatives(
    item.productName,
    item.price,
    prodId,
    item.category
  );

  return {
    id: item.id,
    title: item.title,
    caption: `${item.channelName} · ${item.productName}`,
    category: item.category,
    channelName: item.channelName,
    creatorName: item.channelName,
    creatorHandle: `@${item.channelName.replace(/\s+/g, '')}`,
    creatorVerified: true,
    youtubeId: item.youtubeId,
    videoUrl: item.videoUrl,
    posterUrl,
    duration: 24,
    viewsCount: item.viewsCount || 1,
    likesCount: 0,
    createdAt: 'Just now',
    isUserCreated: true,
    trustScoreLabel: '9.5/10',
    matchType: item.matchType,
    isAffiliateSponsored: item.isAffiliateSponsored,
    comments: [],
    taggedProducts: [
      {
        id: prodId,
        name: item.productName,
        brand,
        variant: `${item.matchType} · ${item.channelName}`,
        category: item.category,
        description: `Creator-tagged product (${item.matchType}) with live USD price comparison across stores.`,
        imageUrl: posterUrl,
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 24,
        confidence: 97.0,
        valueScore: 9.0,
        trustRating: 96,
        worthBreakdown: { quality: 9.2, value: 8.9, satisfaction: 9.1, trend: 8.8 },
        priceHistory30d: [
          Math.round(item.price * 1.16),
          Math.round(item.price * 1.13),
          Math.round(item.price * 1.09),
          Math.round(item.price * 1.06),
          Math.round(item.price * 1.02),
          Math.round(item.price),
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

function normalizeRemoteCategory(raw: unknown, fallbackText: string): ReelCategory {
  const s = String(raw || '').trim();
  if (s === 'Tech' || s === 'Gadgets' || s === 'Beauty' || s === 'Fashion') return s;
  return inferCategoryFromFilename(fallbackText);
}

function normalizeRemoteStore(raw: unknown): StoreName {
  const s = String(raw || '').toLowerCase();
  if (s.includes('best')) return 'Best Buy';
  if (s.includes('walmart')) return 'Walmart';
  if (s.includes('sephora')) return 'Sephora';
  if (s.includes('nike')) return 'Nike';
  return 'Amazon';
}

export function getInitialLocalOrFallbackReels(): VideoPost[] {
  const autoImported = buildAutoImportedReelPosts();
  const verifiedShorts = VERIFIED_SHORTS_FEED.map((item, idx) =>
    verifiedShortToVideoPost(item, idx)
  );
  return [...autoImported, ...verifiedShorts];
}

export interface SyncFeedResult {
  videos: VideoPost[];
  source: 'remote-r2' | 'verified-shorts';
  syncedCount: number;
}

export async function syncDiscoveryFeed(options?: {
  existingCreatorPosts?: VideoPost[];
  shuffleFallback?: boolean;
}): Promise<SyncFeedResult> {
  const creatorPosts =
    options?.existingCreatorPosts ?? loadCreatorPublishedVideos().map(creatorItemToVideoPost);

  const autoImported = buildAutoImportedReelPosts();
  const baseReels = VERIFIED_SHORTS_FEED.map((item, idx) =>
    verifiedShortToVideoPost(item, idx)
  );

  const remoteFeedUrl = String(
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_REELS_FEED_URL || ''
  ).trim();

  if (remoteFeedUrl && /^https?:\/\//i.test(remoteFeedUrl)) {
    try {
      const resp = await fetch(remoteFeedUrl, { headers: { Accept: 'application/json' } });
      if (resp.ok) {
        const json = await resp.json();
        const rawList = Array.isArray(json)
          ? json
          : Array.isArray(json?.items)
          ? json.items
          : Array.isArray(json?.reels)
          ? json.reels
          : [];

        const remotePosts: VideoPost[] = rawList
          .filter(
            (entry: any) =>
              typeof entry?.youtubeId === 'string' ||
              typeof (entry?.videoUrl || entry?.url) === 'string'
          )
          .map((entry: any, idx: number): VideoPost => {
            const videoUrl = String(entry.videoUrl || entry.url || '').trim();
            const parsedFromUrl = parseFilenameToProductMeta(videoUrl || entry.title || 'Featured');
            const productName = String(
              entry.productName || entry.productTag || parsedFromUrl.productName
            );
            const title = String(entry.title || productName);
            const caption = String(entry.caption || parsedFromUrl.caption);
            const category = normalizeRemoteCategory(entry.category, `${title} ${productName}`);
            const price =
              Number(entry.price) > 0
                ? Number(entry.price)
                : getDefaultPriceForCategory(category, idx);
            const store = normalizeRemoteStore(entry.store);
            const id = String(entry.id || `remote-reel-${idx + 1}`);
            const youtubeId =
              typeof entry.youtubeId === 'string' && entry.youtubeId.length === 11
                ? entry.youtubeId
                : undefined;
            const posterUrl =
              typeof entry.posterUrl === 'string' && entry.posterUrl.trim()
                ? entry.posterUrl.trim()
                : youtubeId
                ? getYouTubeThumbnailUrl(youtubeId)
                : getDefaultPosterForCategory(category);

            return verifiedShortToVideoPost(
              {
                id,
                youtubeId,
                mp4Url: videoUrl || undefined,
                posterUrl,
                channelName: String(entry.channelName || 'Comflu Feed'),
                title,
                caption,
                category,
                productTag: productName,
                exactPrice: `$${Math.round(price)}`,
                similarPrice: `$${Math.max(12, Math.round(price * 0.6))}`,
                store,
                trustScore: String(entry.trustScore || '9.6/10'),
              },
              idx
            );
          });

        if (remotePosts.length > 0) {
          return {
            videos: [...creatorPosts, ...remotePosts, ...autoImported, ...baseReels],
            source: 'remote-r2',
            syncedCount: remotePosts.length,
          };
        }
      }
    } catch {
      // Fall back gracefully without interrupting playback
    }
  }

  const orderedBase =
    options?.shuffleFallback && baseReels.length > 1
      ? [...baseReels.slice(1), baseReels[0]]
      : baseReels;

  return {
    videos: [...creatorPosts, ...autoImported, ...orderedBase],
    source: 'verified-shorts',
    syncedCount: orderedBase.length + autoImported.length + creatorPosts.length,
  };
}
