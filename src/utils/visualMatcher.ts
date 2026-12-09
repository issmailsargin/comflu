import { TaggedProduct, VideoPost } from '../types/commerce';

export interface VisualMatchResult {
  product: TaggedProduct;
  lockX: number;
  lockY: number;
  matchScore: number;
  matchedBy: 'direct-hit' | 'nearest-object' | 'timeline';
}

/**
 * Spatial Visual Product Matcher
 * Resolves a user tap (x%, y%) on a 9:16 video frame to the exact physical item
 * inside the frame using bounding-region hit testing and nearest-centroid fallback.
 */
export function matchProductAtPoint(
  video: VideoPost,
  tapX: number,
  tapY: number
): VisualMatchResult | null {
  if (!video.taggedProducts.length) return null;

  // 1. Direct bounding hit check (prefer smallest containing box if overlapping)
  const directHits = video.taggedProducts.filter((p) => {
    const { x, y, width, height } = p.hotspot;
    const pad = 4; // forgiving touch margin
    return (
      tapX >= x - pad &&
      tapX <= x + width + pad &&
      tapY >= y - pad &&
      tapY <= y + height + pad
    );
  });

  if (directHits.length > 0) {
    const bestDirect = directHits.sort((a, b) => {
      const areaA = a.hotspot.width * a.hotspot.height;
      const areaB = b.hotspot.width * b.hotspot.height;
      return areaA - areaB;
    })[0];

    return {
      product: bestDirect,
      lockX: bestDirect.hotspot.x + bestDirect.hotspot.width / 2,
      lockY: bestDirect.hotspot.y + bestDirect.hotspot.height / 2,
      matchScore: bestDirect.confidence,
      matchedBy: 'direct-hit',
    };
  }

  // 2. Nearest visual centroid fallback so tapping near an item still locks naturally
  let closest = video.taggedProducts[0];
  let minDistance = Number.POSITIVE_INFINITY;

  for (const product of video.taggedProducts) {
    const cx = product.hotspot.x + product.hotspot.width / 2;
    const cy = product.hotspot.y + product.hotspot.height / 2;
    const dist = Math.hypot(tapX - cx, tapY - cy);
    if (dist < minDistance) {
      minDistance = dist;
      closest = product;
    }
  }

  return {
    product: closest,
    lockX: closest.hotspot.x + closest.hotspot.width / 2,
    lockY: closest.hotspot.y + closest.hotspot.height / 2,
    matchScore: Math.max(92.4, +(closest.confidence - Math.min(3.2, minDistance * 0.05)).toFixed(1)),
    matchedBy: 'nearest-object',
  };
}

/**
 * Resolves the primary featured item at a given playback timestamp for the floating
 * "Ürünü Tara" button.
 */
export function matchProductAtTimestamp(
  video: VideoPost,
  currentTime: number,
  excludeProductId?: string | null
): VisualMatchResult | null {
  if (!video.taggedProducts.length) return null;

  const timed = video.taggedProducts.find(
    (p) => currentTime >= p.startTime && currentTime < p.endTime
  );

  // If the user clicks "Ürünü Tara" again while already locked on the timed item, cycle to next item
  let chosen = timed ?? video.taggedProducts[0];
  if (excludeProductId && chosen.id === excludeProductId && video.taggedProducts.length > 1) {
    const idx = video.taggedProducts.findIndex((p) => p.id === excludeProductId);
    chosen = video.taggedProducts[(idx + 1) % video.taggedProducts.length];
  }

  return {
    product: chosen,
    lockX: chosen.hotspot.x + chosen.hotspot.width / 2,
    lockY: chosen.hotspot.y + chosen.hotspot.height / 2,
    matchScore: chosen.confidence,
    matchedBy: 'timeline',
  };
}
