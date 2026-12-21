import { VideoPost } from '../types/commerce';
import { REAL_VIDEO_FEED } from './realVideoFeed';

const UPDATED_NOW = new Date().toISOString();

export const INITIAL_VIDEOS: VideoPost[] = REAL_VIDEO_FEED.map((item) => ({
  id: item.id,
  title: item.title,
  caption: item.caption,
  category: item.category,
  channelName: item.channelName,
  creatorName: item.channelName,
  creatorHandle: item.channelHandle,
  creatorVerified: true,
  youtubeVideoId: item.youtubeVideoId,
  posterUrl: item.previewImageUrl,
  duration: 24,
  viewsCount: item.viewsCount,
  likesCount: item.likesCount,
  createdAt: item.createdAt,
  comments: item.comments,
  taggedProducts: [
    {
      id: item.productTag.id,
      name: item.productTag.name,
      brand: item.productTag.brand,
      variant: item.productTag.variant,
      category: item.category,
      description: item.productTag.description,
      imageUrl: item.previewImageUrl,
      focalPoint: item.productTag.focalPoint,
      startTime: 0,
      endTime: 24,
      confidence: item.productTag.confidence,
      valueScore: item.productTag.valueScore,
      trustRating: item.productTag.trustRating,
      worthBreakdown: item.productTag.worthBreakdown,
      priceHistory30d: item.productTag.priceHistory30d,
      hotspot: item.productTag.hotspot,
      specs: item.productTag.specs,
      priceUpdatedAt: UPDATED_NOW,
      offers: item.productTag.offers,
      alternatives: item.productTag.alternatives,
    },
  ],
}));
