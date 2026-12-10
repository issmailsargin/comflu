export type StoreName = 'Trendyol' | 'Hepsiburada' | 'Amazon TR' | 'N11';

export type CategoryFilter = 'Tümü' | 'Kozmetik' | 'Teknoloji' | 'Moda' | 'Ev & Yaşam';

export type ReelCategory = Exclude<CategoryFilter, 'Tümü'>;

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
  variant?: string;
  category: ReelCategory;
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

export interface VideoPost {
  id: string;
  title: string;
  caption: string;
  category: ReelCategory;
  creatorName: string;
  creatorHandle: string;
  creatorVerified: boolean;
  creatorBio?: string;
  creatorFollowers?: number;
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
  url: string;
  addedAt: string;
  priceUpdatedAt?: string;
}

export interface PriceAnalysisSummary {
  fairRangeMin: number;
  fairRangeMax: number;
  verdict: string;
  buyingTip: string;
  akakceUrl: string;
  cimriUrl: string;
}

export interface CameraScanResult {
  id: string;
  name: string;
  brand: string;
  variant?: string;
  category: ReelCategory;
  description: string;
  observedDetails?: string;
  capturedImageUrl: string;
  confidence: number;
  needsVerification?: boolean;
  priceUpdatedAt?: string;
  offers: StoreOffer[];
  alternatives: BudgetAlternative[];
  priceAnalysis?: PriceAnalysisSummary;
  detectedVia?: 'vision' | 'barcode' | 'manual';
  sources?: Array<{ title: string; uri: string }>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'brand' | 'emerald';
}
