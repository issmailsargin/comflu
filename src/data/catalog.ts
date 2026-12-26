import { VideoPost } from '../types/commerce';
import { getInitialLocalOrFallbackReels } from '../services/videoFeedService';

export const INITIAL_VIDEOS: VideoPost[] = getInitialLocalOrFallbackReels();
