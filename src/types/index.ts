export interface VendorDeal {
  id: string;
  vendor: string;
  logo: string;
  price: number;
  currency: string;
  originalPrice?: number;
  discountPercentage?: number;
  inStock: boolean;
  shippingTime: string;
  freeShipping: boolean;
  sellerRating: number;
  sellerReviewCount: number;
  isLowest: boolean;
  affiliateUrl: string;
  badge?: string;
}

export interface ProductAnalysis {
  id: string;
  productName: string;
  brand: string;
  category: string;
  thumbnailUrl: string;
  valueScore: number; // 1 to 10
  trustScore: number; // 0 to 100
  matchScore?: number; // 0.0 to 1.0 (e.g. 0.989)
  aiVerdict: string;
  keyHighlights: string[];
  pros: string[];
  cons: string[];
  specs: Record<string, string>;
  fraudRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  fraudRiskReasoning?: string;
  vendors: VendorDeal[];
  detectedTimestamp?: number;
  boundingBox?: {
    x: number; // percentage
    y: number;
    width: number;
    height: number;
  };
}

export interface CommentItem {
  id: string;
  reelId?: string;
  userId?: string;
  author: string;
  avatar: string;
  text: string;
  timeAgo: string;
  likes: number;
  isLiked?: boolean;
  isVerifiedBuyer?: boolean;
  createdAt?: string;
}

export interface ReelItem {
  id: string;
  title: string;
  description: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatar: string;
  creatorVerified: boolean;
  videoUrl: string;
  posterUrl: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount?: number;
  clicksCount?: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  soundTitle: string;
  soundArtist: string;
  tags?: string[];
  category: 'Tech' | 'Fashion' | 'Home' | 'Beauty' | 'Gadgets' | 'Audio';
  product: ProductAnalysis;
  comments?: CommentItem[];
}

export type DynamicIslandMode = 'minimal' | 'pill' | 'expanded' | 'full-modal';

export type BudgetPreferenceType = 'BUDGET_SAVER' | 'BALANCED' | 'PREMIUM_LUXURY';
export type UserPurposeType = 'SHOPPER' | 'CREATOR_AFFILIATE' | 'BOTH';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  image?: string;
  role: 'USER' | 'CREATOR' | 'ADMIN';
  isOnboarded: boolean;
  interests: string[];
  budgetPreference: BudgetPreferenceType;
  purpose: UserPurposeType;
  savedCount?: number;
  createdAt: string;
}

export interface OnboardingPayload {
  interests: string[];
  budgetPreference: BudgetPreferenceType;
  purpose: UserPurposeType;
}

export interface SavedProductItem {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  brand: string;
  category?: string;
  lowestPrice: number;
  currency: string;
  vendor: string;
  affiliateUrl?: string;
  thumbnailUrl?: string;
  valueScore?: number;
  trustScore?: number;
  savedAt: string;
}

export interface PriceAlertItem {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  targetPrice: number;
  currentPrice: number;
  currency: string;
  isActive: boolean;
  notifyEmail: boolean;
  createdAt: string;
}

