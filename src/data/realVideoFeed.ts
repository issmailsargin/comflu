import { VerifiedShortItem } from '../types/commerce';
import { buildCuratedVerifiedShorts } from './productCatalog';

/**
 * Live-verified, oEmbed-confirmed YouTube Shorts product reviews across Teknoloji, Moda, Güzellik, and Ev & Yaşam.
 * Sourced directly from the 30-item canonical verified catalog in `productCatalog.ts`.
 */
export const VERIFIED_SHORTS_FEED: VerifiedShortItem[] = buildCuratedVerifiedShorts();

export const FALLBACK_REEL_FEED = VERIFIED_SHORTS_FEED;
