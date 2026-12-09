export type StoreName = 'Amazon' | 'Best Buy' | 'Walmart' | 'Target';

export type SortOption = 'lowest-price' | 'fastest-delivery';

export type BottomTab = 'reels' | 'camera' | 'post' | 'bag';

export interface StoreOffer {
  id: string;
  store: StoreName;
  price: number;
  shippingCost: number;
  deliveryDays: number;
  deliveryEstimate: string;
  inStock: boolean;
  stockCount?: number;
  sellerName: string;
  rating: number;
  reviewCount: number;
  url: string;
}

export interface BudgetAlternative {
  id: string;
  name: string;
  brand: string;
  price: number;
  store: StoreName;
  reason: string;
  url: string;
}

export interface ProductHotspot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TaggedProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  imageUrl: string;
  focalPoint?: string;
  startTime: number;
  endTime: number;
  confidence: number;
  hotspot: ProductHotspot;
  specs: string[];
  offers: StoreOffer[];
  alternatives: BudgetAlternative[];
}

export interface VideoComment {
  id: string;
  author: string;
  handle: string;
  text: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
}

export interface VideoPost {
  id: string;
  title: string;
  caption: string;
  creatorName: string;
  creatorHandle: string;
  creatorVerified: boolean;
  videoUrl?: string;
  posterUrl: string;
  duration: number;
  viewsCount: number;
  likesCount: number;
  comments: VideoComment[];
  taggedProducts: TaggedProduct[];
  createdAt: string;
  isUserCreated?: boolean;
}

export interface BagItem {
  id: string;
  productId: string;
  videoId?: string;
  productName: string;
  brand: string;
  imageUrl: string;
  focalPoint?: string;
  store: StoreName;
  price: number;
  shippingCost: number;
  deliveryEstimate: string;
  url: string;
  addedAt: string;
}

export interface CameraScanResult {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  capturedImageUrl: string;
  confidence: number;
  offers: StoreOffer[];
  alternatives: BudgetAlternative[];
  sources?: Array<{ title: string; uri: string }>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'cyan' | 'amber';
}
