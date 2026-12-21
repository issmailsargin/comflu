export type StoreName =
  | 'Amazon'
  | 'Google Shopping'
  | 'Best Buy'
  | 'Sephora'
  | 'Nike'
  | 'eBay'
  | 'Apple Store'
  | 'Target'
  | 'Walmart'
  | 'Official Store';

export type CategoryFilter = 'All' | 'Tech' | 'Beauty' | 'Fashion' | 'Gadgets';

export type ReelCategory = Exclude<CategoryFilter, 'All'>;

export type SortOption = 'lowest-price' | 'fastest-delivery';

export type BottomTab = 'reels' | 'camera' | 'bag';

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export interface StoreOffer {
  id: string;
  store: StoreName;
  price: number;
  shippingCost: number;
  deliveryDays: number;
  deliveryEstimate: string;
  inStock: boolean;
  stockCount?: number;
  stockStatus?: StockStatus;
  sellerName: string;
  sellerTrustScore?: number;
  rating: number;
  reviewCount: number;
  isSponsored?: boolean;
  isAffiliate?: boolean;
  url: string;
}

export interface BudgetAlternative {
  id: string;
  name: string;
  brand: string;
  price: number;
  shippingCost?: number;
  deliveryEstimate?: string;
  stockStatus?: StockStatus;
  sellerTrustScore?: number;
  store: StoreName;
  reason: string;
  isSponsored?: boolean;
  isAffiliate?: boolean;
  url: string;
}

export interface ProductHotspot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WorthBreakdown {
  quality: number;
  value: number;
  satisfaction: number;
  trend: number;
}

export interface TaggedProduct {
  id: string;
  name: string;
  brand: string;
  variant?: string;
  category: ReelCategory;
  description: string;
  imageUrl: string;
  focalPoint?: string;
  startTime: number;
  endTime: number;
  confidence: number;
  valueScore: number;
  trustRating: number;
  worthBreakdown: WorthBreakdown;
  priceHistory30d: number[];
  hotspot: ProductHotspot;
  specs: string[];
  offers: StoreOffer[];
  alternatives: BudgetAlternative[];
  priceUpdatedAt?: string;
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

export interface RealVideoFeedItem {
  id: string;
  title: string;
  caption: string;
  channelName: string;
  channelHandle: string;
  category: ReelCategory;
  youtubeVideoId: string;
  previewImageUrl: string;
  viewsCount: number;
  likesCount: number;
  createdAt: string;
  productTag: {
    id: string;
    name: string;
    brand: string;
    variant: string;
    description: string;
    focalPoint?: string;
    confidence: number;
    valueScore: number;
    trustRating: number;
    worthBreakdown: WorthBreakdown;
    priceHistory30d: number[];
    hotspot: ProductHotspot;
    specs: string[];
    offers: StoreOffer[];
    alternatives: BudgetAlternative[];
  };
  comments: VideoComment[];
}

export interface VideoPost {
  id: string;
  title: string;
  caption: string;
  category: ReelCategory;
  channelName: string;
  creatorName: string;
  creatorHandle: string;
  creatorVerified: boolean;
  creatorBio?: string;
  creatorFollowers?: number;
  youtubeVideoId?: string;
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
  variant?: string;
  imageUrl: string;
  focalPoint?: string;
  store: StoreName;
  price: number;
  shippingCost: number;
  deliveryEstimate: string;
  stockStatus?: StockStatus;
  sellerTrustScore?: number;
  url: string;
  addedAt: string;
  priceUpdatedAt?: string;
}

export interface PriceAnalysisSummary {
  fairRangeMin: number;
  fairRangeMax: number;
  verdict: string;
  buyingTip: string;
  googleShoppingUrl: string;
  amazonUrl: string;
}

export interface CameraScanResult {
  id: string;
  name: string;
  productName?: string;
  brand: string;
  variant?: string;
  category: ReelCategory;
  description: string;
  worthItSummary?: string;
  observedDetails?: string;
  capturedImageUrl: string;
  confidence: number;
  valueScore: number;
  trustRating: number;
  bestPrice?: number;
  worthBreakdown: WorthBreakdown;
  priceHistory30d: number[];
  needsVerification?: boolean;
  priceUpdatedAt?: string;
  offers: StoreOffer[];
  alternatives: BudgetAlternative[];
  priceAnalysis?: PriceAnalysisSummary;
  detectedVia?: 'vision' | 'barcode' | 'manual' | 'grounded';
  grounded?: boolean;
  sources?: Array<{ title: string; uri: string }>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'brand' | 'emerald';
}
