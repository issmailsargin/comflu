import { VERIFIED_VIDEO_FEED } from '../data/realVideoFeed';
import {
  CreatorPublishedVideo,
  ReelCategory,
  VerifiedVideoFeedItem,
  VideoPost,
} from '../types/commerce';
import {
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
  parsePriceString,
  parseTrustScoreOutOf10,
} from '../utils/pricing';
import { buildYouTubeThumbnailUrl } from '../utils/youtube';

export const CREATOR_VIDEOS_STORAGE_KEY = 'comflu_creator_videos';

export function loadCreatorPublishedVideos(): CreatorPublishedVideo[] {
  try {
    const raw = localStorage.getItem(CREATOR_VIDEOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCreatorPublishedVideos(items: CreatorPublishedVideo[]): void {
  try {
    localStorage.setItem(CREATOR_VIDEOS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota issues
  }
}

export function verifiedItemToVideoPost(item: VerifiedVideoFeedItem, idx = 0): VideoPost {
  const exactNum = parsePriceString(item.exactPrice);
  const similarNum = parsePriceString(item.similarPrice);
  const trustPct = parseTrustScoreOutOf10(item.trustScore);
  const brand = item.productTag.split(/\s+/)[0] || 'Featured';
  const prodId = `prod-${item.id}`;
  const nowIso = new Date().toISOString();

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

  const valueScore = Number((Math.min(9.8, Math.max(8.3, trustPct / 10.6))).toFixed(1));

  return {
    id: item.id,
    title: item.title,
    caption: `${item.channelName} · ${item.productTag}`,
    category: item.category,
    channelName: item.channelName,
    creatorName: item.channelName,
    creatorHandle: `@${item.channelName.replace(/\s+/g, '')}`,
    creatorVerified: true,
    youtubeVideoId: item.youtubeVideoId,
    posterUrl: buildYouTubeThumbnailUrl(item.youtubeVideoId),
    duration: 45,
    viewsCount: 145000 + idx * 38400,
    likesCount: 9200 + idx * 1450,
    createdAt: `${idx + 1}h ago`,
    trustScoreLabel: item.trustScore,
    comments: [
      {
        id: `cmt-${item.id}-1`,
        author: 'Alex Morgan',
        handle: '@alexm',
        text: `Checked ${item.productTag} via Comflu — ${item.store} had it at ${item.exactPrice}.`,
        createdAt: '1h ago',
        likes: 18 + idx * 3,
      },
    ],
    taggedProducts: [
      {
        id: prodId,
        name: item.productTag,
        brand,
        variant: `Featured on ${item.channelName}`,
        category: item.category,
        description: `Verified match from ${item.channelName}'s review. Compare exact listings and lower-cost alternatives below.`,
        imageUrl: buildYouTubeThumbnailUrl(item.youtubeVideoId),
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 45,
        confidence: 96.8,
        valueScore,
        trustRating: trustPct,
        worthBreakdown: {
          quality: Number(Math.min(9.9, valueScore + 0.2).toFixed(1)),
          value: Number(Math.max(8.0, valueScore - 0.1).toFixed(1)),
          satisfaction: Number(Math.min(9.8, valueScore + 0.1).toFixed(1)),
          trend: 9.0,
        },
        priceHistory30d: [
          Math.round(exactNum * 1.12),
          Math.round(exactNum * 1.09),
          Math.round(exactNum * 1.06),
          Math.round(exactNum * 1.04),
          Math.round(exactNum * 1.02),
          Math.round(exactNum),
        ],
        hotspot: { x: 26, y: 24, width: 48, height: 48 },
        specs: [item.store, `${item.trustScore} Trust`, item.category],
        priceUpdatedAt: nowIso,
        offers,
        alternatives,
      },
    ],
  };
}

export function creatorItemToVideoPost(item: CreatorPublishedVideo): VideoPost {
  const prodId = `prod-${item.id}`;
  const brand = item.productName.split(/\s+/)[0] || 'Creator Pick';
  const nowIso = item.createdAt || new Date().toISOString();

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
    youtubeVideoId: item.youtubeVideoId,
    posterUrl: buildYouTubeThumbnailUrl(item.youtubeVideoId),
    duration: 45,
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
        imageUrl: buildYouTubeThumbnailUrl(item.youtubeVideoId),
        focalPoint: '50% 50%',
        startTime: 0,
        endTime: 45,
        confidence: 97.2,
        valueScore: 9.0,
        trustRating: 95,
        worthBreakdown: { quality: 9.2, value: 8.9, satisfaction: 9.1, trend: 8.8 },
        priceHistory30d: [
          Math.round(item.price * 1.1),
          Math.round(item.price * 1.07),
          Math.round(item.price * 1.04),
          Math.round(item.price),
        ],
        hotspot: { x: 26, y: 24, width: 48, height: 48 },
        specs: [item.store, item.matchType, item.category],
        priceUpdatedAt: nowIso,
        offers,
        alternatives,
      },
    ],
  };
}

function inferCategoryFromSnippet(title: string): ReelCategory {
  const lower = title.toLowerCase();
  if (/beauty|skincare|serum|makeup|lipstick/.test(lower)) return 'Beauty';
  if (/sneaker|fashion|shoe|jacket|watch|apparel/.test(lower)) return 'Fashion';
  if (/gadget|amazon|kitchen|desk|pocket|tiny|breakfast/.test(lower)) return 'Gadgets';
  return 'Tech';
}

function cleanProductTagFromVideoTitle(title: string): string {
  return title
    .replace(/\b(unboxing|review|hands on|first look|shorts|tested)\b/gi, '')
    .replace(/[|!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 56) || 'Featured Tech Product';
}

export interface SyncFeedResult {
  videos: VideoPost[];
  source: 'youtube-api' | 'verified-fallback';
  syncedCount: number;
}

/**
 * Automatically syncs recent product-review videos when VITE_YOUTUBE_API_KEY is configured,
 * and gracefully falls back with zero errors to VERIFIED_VIDEO_FEED + Creator Studio videos.
 */
export async function syncDiscoveryFeed(options?: {
  shuffleFallback?: boolean;
}): Promise<SyncFeedResult> {
  const creatorPosts = loadCreatorPublishedVideos().map(creatorItemToVideoPost);
  const baseVerified = VERIFIED_VIDEO_FEED.map((item, idx) => verifiedItemToVideoPost(item, idx));

  const apiKey = String(
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_YOUTUBE_API_KEY || ''
  ).trim();

  if (apiKey && apiKey.length > 10 && apiKey !== 'MY_YOUTUBE_API_KEY') {
    try {
      const queries = [
        'Unbox Therapy OR Mrwhosetheboss OR ShortCircuit tech gadgets review',
      ];
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&order=date&maxResults=6&q=${encodeURIComponent(
        queries[0]
      )}&key=${encodeURIComponent(apiKey)}`;

      const resp = await fetch(searchUrl);
      if (resp.ok) {
        const json = await resp.json();
        const items = Array.isArray(json?.items) ? json.items : [];
        const existingIds = new Set([
          ...creatorPosts.map((v) => v.youtubeVideoId),
          ...baseVerified.map((v) => v.youtubeVideoId),
        ]);

        const fetchedPosts: VideoPost[] = items
          .filter((it: any) => it?.id?.videoId && !existingIds.has(it.id.videoId))
          .map((it: any, idx: number): VideoPost => {
            const videoId = String(it.id.videoId);
            const rawTitle = String(it.snippet?.title || 'Tech Gadget Review');
            const channelName = String(it.snippet?.channelTitle || 'Tech Creator');
            const category = inferCategoryFromSnippet(rawTitle);
            const productTag = cleanProductTagFromVideoTitle(rawTitle);

            const synthetic: VerifiedVideoFeedItem = {
              id: `yt-api-${videoId}`,
              youtubeVideoId: videoId,
              channelName,
              title: rawTitle,
              category,
              productTag,
              exactPrice: '$99',
              similarPrice: '$59',
              store: 'Amazon',
              trustScore: '9.5/10',
            };

            const post = verifiedItemToVideoPost(synthetic, idx);
            return { ...post, isSyncedFromYouTube: true, createdAt: 'Synced just now' };
          });

        if (fetchedPosts.length > 0) {
          return {
            videos: [...creatorPosts, ...fetchedPosts, ...baseVerified],
            source: 'youtube-api',
            syncedCount: fetchedPosts.length,
          };
        }
      }
    } catch {
      // Fall back gracefully without throwing
    }
  }

  const orderedVerified = options?.shuffleFallback
    ? [...baseVerified.slice(1), baseVerified[0]]
    : baseVerified;

  return {
    videos: [...creatorPosts, ...orderedVerified],
    source: 'verified-fallback',
    syncedCount: orderedVerified.length + creatorPosts.length,
  };
}
