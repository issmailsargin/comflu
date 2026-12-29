import { MEDIA_ASSETS } from '../data/mediaAssets';
import {
  CreatorPublishedVideo,
  ReelCategory,
  StoreName,
  VerifiedShortItem,
  VideoPost,
} from '../types/commerce';
import {
  canonicalizeProductTitle,
  enforceRealisticUSDPrice,
  formatMatchTypeTR,
  formatUSD,
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
  parsePriceString,
  parseTrustScoreOutOf10,
} from '../utils/pricing';
import { getYouTubeThumbnailUrl } from '../utils/youtube';
import {
  fetchScalableYouTubeFeed,
  getCuratedFallbackPosts,
  isYouTubeVideoBroken,
} from './youtubeFeedService';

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
      return 42 + (seed % 3) * 14;
    case 'Fashion':
      return 115 + (seed % 3) * 20;
    case 'Tech':
      return 299 + (seed % 3) * 50;
    case 'Gadgets':
    default:
      return 89 + (seed % 3) * 30;
  }
}

export function cleanProductTitle(rawTitle: string): string {
  return canonicalizeProductTitle(rawTitle);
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
      ?.replace(/\.mp4(\?.*)?$/i, '') || 'Öne Çıkan Ürün';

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

  const productName = canonicalizeProductTitle(words.join(' ') || 'Öne Çıkan Ürün');
  const category = inferCategoryFromFilename(cleaned);
  const caption = `${productName} için doğrulanmış Amazon, Best Buy ve Walmart USD fiyat karşılaştırması.`;

  return { productName, caption, category };
}

export function buildAutoImportedReelPosts(): VideoPost[] {
  const entries = Object.entries(LOCAL_MP4_MODULES);
  if (entries.length === 0) return [];

  return entries.map(([filePath, resolvedUrl], idx) => {
    const { productName, caption, category } = parseFilenameToProductMeta(filePath);
    const id = `local-reel-${idx + 1}`;
    const prodId = `prod-${id}`;
    const basePrice = enforceRealisticUSDPrice(
      productName,
      getDefaultPriceForCategory(category, idx),
      category
    );
    const posterUrl = getDefaultPosterForCategory(category);
    const brand = productName.split(/\s+/)[0] || 'Comflu';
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
      createdAt: 'Yerel Video',
      isAutoImportedReel: true,
      trustScoreLabel: '9.6/10',
      comments: [
        {
          id: `cmt-${id}-1`,
          author: 'Mert Kaya',
          handle: '@mertk',
          text: `${productName} fiyatını Amazon, Best Buy ve Walmart arasında karşılaştırdım — ${formatUSD(
            Math.round(basePrice * 0.09)
          )} tasarruf ettim.`,
          createdAt: 'Az önce',
          likes: 14 + idx,
        },
      ],
      taggedProducts: [
        {
          id: prodId,
          name: productName,
          brand,
          variant: 'Videoda: Comflu Reels',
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
            Math.round(basePrice * 1.15),
            Math.round(basePrice * 1.12),
            Math.round(basePrice * 1.09),
            Math.round(basePrice * 1.06),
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
  const cleanProductName = canonicalizeProductTitle(item.productTag || item.title);
  const exactNum = enforceRealisticUSDPrice(
    cleanProductName,
    parsePriceString(item.exactPrice),
    item.category
  );
  const similarNum = parsePriceString(item.similarPrice);
  const trustPct = Math.min(99, Math.max(94, parseTrustScoreOutOf10(item.trustScore)));
  const brand = cleanProductName.split(/\s+/)[0] || 'Comflu';
  const prodId = `prod-${item.id}`;
  const nowIso = new Date().toISOString();
  const resolvedPoster =
    item.posterUrl ||
    (item.youtubeId
      ? getYouTubeThumbnailUrl(item.youtubeId)
      : getDefaultPosterForCategory(item.category));

  const offers = generateStoreOffersForPrice(
    cleanProductName,
    exactNum,
    prodId,
    item.category,
    item.store,
    undefined,
    trustPct,
    false
  );

  const alternatives = generateBudgetAlternatives(
    cleanProductName,
    exactNum,
    prodId,
    item.category,
    similarNum
  );

  const valueScore = Number(Math.min(9.8, Math.max(8.4, trustPct / 10.6)).toFixed(1));

  return {
    id: item.id,
    title: cleanProductName,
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
    createdAt: `${idx + 1} sa önce`,
    trustScoreLabel: item.trustScore,
    comments: [
      {
        id: `cmt-${item.id}-1`,
        author: 'Selin Demir',
        handle: '@selind',
        text: `${cleanProductName} fiyatını Comflu ile kontrol ettim — ${item.store} üzerinde ${formatUSD(
          exactNum
        )} ile en iyi teklif çıktı.`,
        createdAt: '1 sa önce',
        likes: 16 + idx * 2,
      },
    ],
    taggedProducts: [
      {
        id: prodId,
        name: cleanProductName,
        brand,
        variant: `Videoda: ${item.channelName}`,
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
          Math.round(exactNum * 1.14),
          Math.round(exactNum * 1.11),
          Math.round(exactNum * 1.08),
          Math.round(exactNum * 1.05),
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

export const fallbackItemToVideoPost = verifiedShortToVideoPost;

export function creatorItemToVideoPost(item: CreatorPublishedVideo): VideoPost {
  const prodId = `prod-${item.id}`;
  const cleanProductName = canonicalizeProductTitle(item.productName || item.title);
  const realisticPrice = enforceRealisticUSDPrice(cleanProductName, item.price, item.category);
  const brand = cleanProductName.split(/\s+/)[0] || 'Comflu';
  const nowIso = item.createdAt || new Date().toISOString();
  const posterUrl =
    item.posterUrl ||
    (item.youtubeId
      ? getYouTubeThumbnailUrl(item.youtubeId)
      : getDefaultPosterForCategory(item.category));

  const offers = generateStoreOffersForPrice(
    cleanProductName,
    realisticPrice,
    prodId,
    item.category,
    item.store,
    item.storeUrl,
    95,
    item.isAffiliateSponsored
  );

  const alternatives = generateBudgetAlternatives(
    cleanProductName,
    realisticPrice,
    prodId,
    item.category
  );

  return {
    id: item.id,
    title: cleanProductName,
    caption: `${item.channelName} · ${cleanProductName}`,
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
    createdAt: 'Az önce',
    isUserCreated: true,
    trustScoreLabel: '9.5/10',
    matchType: item.matchType,
    isAffiliateSponsored: item.isAffiliateSponsored,
    comments: [],
    taggedProducts: [
      {
        id: prodId,
        name: cleanProductName,
        brand,
        variant: `${formatMatchTypeTR(item.matchType)} · ${item.channelName}`,
        category: item.category,
        description: `Üretici tarafından etiketlenmiş ürün (${formatMatchTypeTR(
          item.matchType
        )}) — canlı USD mağaza fiyat karşılaştırması.`,
        imageUrl: posterUrl,
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 24,
        confidence: 97.0,
        valueScore: 9.0,
        trustRating: 96,
        worthBreakdown: { quality: 9.2, value: 8.9, satisfaction: 9.1, trend: 8.8 },
        priceHistory30d: [
          Math.round(realisticPrice * 1.14),
          Math.round(realisticPrice * 1.1),
          Math.round(realisticPrice * 1.07),
          Math.round(realisticPrice * 1.04),
          Math.round(realisticPrice * 1.02),
          Math.round(realisticPrice),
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

export function automationRecordToVideoPost(entry: any, idx = 0): VideoPost {
  const category = normalizeRemoteCategory(entry.category, `${entry.title} ${entry.productName}`);
  const rawStores = Array.isArray(entry.stores) ? entry.stores : [];
  const productName = canonicalizeProductTitle(
    String(entry.productName || entry.title || 'Öne Çıkan Ürün')
  );
  const prodId = `prod-${entry.id || entry.sourceId || idx}`;
  const nowIso = String(entry.createdAt || new Date().toISOString());

  const sortedStores = [...rawStores].sort((a: any, b: any) => {
    if ((a?.inStock !== false) !== (b?.inStock !== false)) {
      return a?.inStock !== false ? -1 : 1;
    }
    return Number(a?.price || 0) - Number(b?.price || 0);
  });

  const lowestStore = sortedStores[0];
  const rawBasePrice = Number(lowestStore?.price) || getDefaultPriceForCategory(category, idx);
  const basePrice = enforceRealisticUSDPrice(productName, rawBasePrice, category);

  const offers =
    sortedStores.length > 0
      ? sortedStores.map((s: any, sIdx: number) => ({
          id: `${prodId}-s-${sIdx}`,
          store: String(s.name || 'Amazon').replace(/\s+TR$/i, ''),
          price: enforceRealisticUSDPrice(productName, Number(s.price) || basePrice, category),
          currency: 'USD',
          shippingCost: 0,
          deliveryDays: sIdx === 0 ? 2 : 3,
          deliveryEstimate: sIdx <= 1 ? 'Ücretsiz 2 Gün Kargo' : 'Ücretsiz 3 Gün Kargo',
          inStock: s.inStock !== false,
          stockCount: s.inStock === false ? 0 : 12,
          stockStatus: (s.inStock === false ? 'Out of Stock' : 'In Stock') as
            | 'In Stock'
            | 'Out of Stock',
          sellerName: `${String(s.name || 'Amazon').replace(/\s+TR$/i, '')} Doğrulanmış`,
          sellerTrustScore: Math.max(92, 98 - sIdx),
          rating: Number((4.9 - sIdx * 0.1).toFixed(1)),
          reviewCount: 420 + sIdx * 110,
          updatedAt: String(s.updatedAt || nowIso),
          url: String(
            s.url || 'https://www.google.com/search?tbm=shop&q=' + encodeURIComponent(productName)
          ),
        }))
      : generateStoreOffersForPrice(productName, basePrice, prodId, category);

  const rawHistory = Array.isArray(entry.priceHistory) ? entry.priceHistory : [];
  const priceHistory30d =
    rawHistory.length >= 2
      ? rawHistory.map((h: any) =>
          enforceRealisticUSDPrice(productName, Number(h.lowestPrice) || basePrice, category)
        )
      : [
          Math.round(basePrice * 1.14),
          Math.round(basePrice * 1.1),
          Math.round(basePrice * 1.07),
          Math.round(basePrice * 1.03),
          Math.round(basePrice),
        ];

  const posterUrl =
    String(entry.posterUrl || '').trim() ||
    (entry.youtubeId
      ? getYouTubeThumbnailUrl(entry.youtubeId)
      : getDefaultPosterForCategory(category));

  return {
    id: String(entry.id || `auto-${entry.sourceId || idx}`),
    title: productName,
    caption: String(entry.caption || entry.aiComment || productName),
    category,
    channelName: String(entry.channelName || 'Comflu Keşif'),
    creatorName: String(entry.channelName || 'Comflu Keşif'),
    creatorHandle: '@comflu_auto',
    creatorVerified: true,
    youtubeId:
      typeof entry.youtubeId === 'string' && entry.youtubeId.length === 11
        ? entry.youtubeId
        : undefined,
    videoUrl: typeof entry.videoUrl === 'string' && entry.videoUrl ? entry.videoUrl : undefined,
    posterUrl,
    duration: 24,
    viewsCount: 1200 + idx * 140,
    likesCount: 94 + idx * 17,
    createdAt: nowIso,
    isSyncedFromRemote: true,
    trustScoreLabel: '9.6/10',
    region: 'GLOBAL',
    status: entry.status === 'published' ? 'published' : 'pending_review',
    sourceId: entry.sourceId,
    aiComment: entry.aiComment,
    comments: [],
    taggedProducts: [
      {
        id: prodId,
        name: productName,
        brand: String(entry.brand || productName.split(/\s+/)[0] || 'Comflu'),
        variant: `Videoda: ${String(entry.channelName || 'Comflu Keşif')}`,
        category,
        description: String(entry.aiComment || entry.caption || productName),
        imageUrl: posterUrl,
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 24,
        confidence: 97,
        valueScore: 9.2,
        trustRating: 96,
        worthBreakdown: { quality: 9.2, value: 9.3, satisfaction: 9.1, trend: 9.0 },
        priceHistory30d,
        hotspot: { x: 26, y: 24, width: 48, height: 48 },
        specs: offers.map((o) => o.store),
        priceUpdatedAt: nowIso,
        offers,
        alternatives: generateBudgetAlternatives(productName, basePrice, prodId, category),
        region: 'GLOBAL',
        stores: rawStores,
        priceHistory: rawHistory,
        aiComment: entry.aiComment,
        status: entry.status,
        sourceId: entry.sourceId,
      },
    ],
  };
}

export function getInitialLocalOrFallbackReels(): VideoPost[] {
  const autoImported = buildAutoImportedReelPosts();
  const curatedShorts = getCuratedFallbackPosts();
  return [...autoImported, ...curatedShorts];
}

export interface SyncFeedResult {
  videos: VideoPost[];
  source: 'remote-r2' | 'youtube-live' | 'verified-shorts';
  syncedCount: number;
}

function deduplicatePostsByYoutubeId(posts: VideoPost[]): VideoPost[] {
  const seenYt = new Set<string>();
  const seenIds = new Set<string>();
  const result: VideoPost[] = [];
  for (const post of posts) {
    if (!post?.id || seenIds.has(post.id)) continue;
    if (post.youtubeId) {
      if (seenYt.has(post.youtubeId)) continue;
      seenYt.add(post.youtubeId);
    }
    seenIds.add(post.id);
    result.push(post);
  }
  return result;
}

export async function syncDiscoveryFeed(options?: {
  existingCreatorPosts?: VideoPost[];
  shuffleFallback?: boolean;
}): Promise<SyncFeedResult> {
  const creatorPosts =
    options?.existingCreatorPosts ?? loadCreatorPublishedVideos().map(creatorItemToVideoPost);

  const autoImported = buildAutoImportedReelPosts();
  const [scalableFeed, persistedGlobalPosts] = await Promise.all([
    fetchScalableYouTubeFeed(),
    import('./reelsPersistenceService').then((m) => m.fetchGlobalPersistedReels()).catch(() => []),
  ]);
  const baseReels = scalableFeed.posts.filter((p) => !isYouTubeVideoBroken(p.youtubeId));

  let automationPosts: VideoPost[] = [];
  try {
    const autoResp = await fetch('/api/reels', { headers: { Accept: 'application/json' } });
    if (autoResp.ok) {
      const autoJson = await autoResp.json();
      const rawAuto = Array.isArray(autoJson?.automationReels) ? autoJson.automationReels : [];
      automationPosts = rawAuto
        .filter((item: any) => item?.status === 'published')
        .map((item: any, idx: number) => automationRecordToVideoPost(item, idx));
    }
  } catch {
    // Non-blocking fallback when static or offline
  }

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
            const productName = canonicalizeProductTitle(
              String(entry.productName || entry.productTag || parsedFromUrl.productName)
            );
            const title = productName;
            const caption = String(entry.caption || parsedFromUrl.caption);
            const category = normalizeRemoteCategory(entry.category, `${title} ${productName}`);
            const rawPrice =
              Number(entry.price) > 0
                ? Number(entry.price)
                : getDefaultPriceForCategory(category, idx);
            const price = enforceRealisticUSDPrice(productName, rawPrice, category);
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
                channelName: String(entry.channelName || 'Comflu Keşif'),
                title,
                caption,
                category,
                productTag: productName,
                exactPrice: `$${Math.round(price)}`,
                similarPrice: `$${Math.max(14, Math.round(price * 0.62))}`,
                store,
                trustScore: String(entry.trustScore || '9.6/10'),
              },
              idx
            );
          });

        if (remotePosts.length > 0) {
          const mergedAll = deduplicatePostsByYoutubeId([
            ...persistedGlobalPosts,
            ...automationPosts,
            ...creatorPosts,
            ...remotePosts,
            ...autoImported,
            ...baseReels,
          ]);
          return {
            videos: mergedAll,
            source: 'remote-r2',
            syncedCount: mergedAll.length,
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

  const mergedDefault = deduplicatePostsByYoutubeId([
    ...persistedGlobalPosts,
    ...automationPosts,
    ...creatorPosts,
    ...autoImported,
    ...orderedBase,
  ]);

  return {
    videos: mergedDefault,
    source:
      persistedGlobalPosts.length > 0 || automationPosts.length > 0
        ? 'remote-r2'
        : scalableFeed.mode === 'live-api'
        ? 'youtube-live'
        : 'verified-shorts',
    syncedCount: mergedDefault.length,
  };
}
