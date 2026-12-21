import { VERIFIED_VIDEO_FEED } from './realVideoFeed';
import { VideoPost } from '../types/commerce';
import { verifiedItemToVideoPost } from '../services/videoFeedService';

export const INITIAL_VIDEOS: VideoPost[] = VERIFIED_VIDEO_FEED.map((item, idx) =>
  verifiedItemToVideoPost(item, idx)
);
