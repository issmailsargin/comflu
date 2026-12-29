export type StoreName =
  | 'Amazon'
  | 'Google Shopping'
  | 'Google Store'
  | 'Best Buy'
  | 'Sephora'
  | 'Ulta'
  | 'Nordstrom'
  | 'Nike'
  | 'eBay'
  | 'Apple Store'
  | 'DJI Store'
  | 'Target'
  | 'Walmart'
  | 'Official Store'
  | 'Trendyol'
  | 'Hepsiburada'
  | 'Amazon TR'
  | 'Teknosa'
  | 'Vatan'
  | 'MediaMarkt'
  | 'N11'
  | (string & {});

export type ProductRegion = 'TR' | 'GLOBAL';
export type ProductPublishStatus = 'published' | 'pending_review';

export interface RegionalStoreOffer {
  name: string;
  price: number;
  currency: string;
  url: string;
  inStock: boolean;
  updatedAt: string;
}

export interface PriceHistoryPoint {
  date: string;
  lowestPrice: number;
  store: string;
}

export type CategoryFilter = 'All' | 'Tech' | 'Gadgets' | 'Beauty' | 'Fashion';

export type ReelCategory = Exclude<CategoryFilter, 'All'>;

export type SortOption = 'lowest-price' | 'fastest-delivery';

export type BottomTab = 'reels' | 'camera' | 'post' | 'bag';

export interface ComfluUserProfile {
  name: string;
  email?: string;
  provider: 'apple' | 'google' | 'email' | 'guest';
}

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export interface StoreOffer {
  id: string;
  store: StoreName;
  price: number;
  currency?: string;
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
  updatedAt?: string;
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
  region?: ProductRegion;
  stores?: RegionalStoreOffer[];
  priceHistory?: PriceHistoryPoint[];
  aiComment?: string;
  status?: ProductPublishStatus;
  sourceId?: string;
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

export interface VerifiedShortItem {
  id: string;
  youtubeId?: string;
  mp4Url?: string;
  posterUrl: string;
  channelName: string;
  title: string;
  caption: string;
  category: ReelCategory;
  productTag: string;
  exactPrice: string;
  similarPrice: string;
  store: StoreName;
  trustScore: string;
}

export type FallbackReelItem = VerifiedShortItem;

export interface CreatorPublishedVideo {
  id: string;
  youtubeId?: string;
  videoUrl?: string;
  posterUrl?: string;
  title: string;
  channelName: string;
  category: ReelCategory;
  productName: string;
  matchType: 'Exact Match' | 'Similar Match';
  store: StoreName;
  price: number;
  storeUrl: string;
  isAffiliateSponsored: boolean;
  createdAt: string;
  viewsCount: number;
  scansCount: number;
  clicksCount: number;
}

export interface PendingFrameScan {
  id: number;
  imageDataUrl?: string;
  queryHint?: string;
  snapshotUrl?: string;
  hint?: string;
  fallbackProduct?: TaggedProduct;
  fallbackCaption?: string;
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
  youtubeId?: string;
  videoUrl?: string;
  posterUrl: string;
  duration: number;
  viewsCount: number;
  likesCount: number;
  comments: VideoComment[];
  taggedProducts: TaggedProduct[];
  createdAt: string;
  isUserCreated?: boolean;
  isAutoImportedReel?: boolean;
  isSyncedFromRemote?: boolean;
  trustScoreLabel?: string;
  matchType?: 'Exact Match' | 'Similar Match';
  isAffiliateSponsored?: boolean;
  region?: ProductRegion;
  status?: ProductPublishStatus;
  sourceId?: string;
  aiComment?: string;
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
  currency?: string;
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
  region?: ProductRegion;
  stores?: RegionalStoreOffer[];
  priceHistory?: PriceHistoryPoint[];
  aiComment?: string;
  status?: ProductPublishStatus;
  sourceId?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'brand' | 'emerald';
  actionLabel?: string;
  onAction?: () => void;
}
