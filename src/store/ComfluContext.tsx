import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useCallback,
  useRef,
} from 'react';
import {
  BagItem,
  BottomTab,
  CameraScanResult,
  CategoryFilter,
  ComfluUserProfile,
  CreatorPublishedVideo,
  PendingFrameScan,
  ProductRegion,
  ReelCategory,
  SortOption,
  StoreName,
  StoreOffer,
  TaggedProduct,
  ToastMessage,
  VideoComment,
  VideoPost,
} from '../types/commerce';
import { INITIAL_VIDEOS } from '../data/catalog';
import {
  creatorItemToVideoPost,
  loadCreatorPublishedVideos,
  saveCreatorPublishedVideos,
  syncDiscoveryFeed,
} from '../services/videoFeedService';
import { removeLocalPersistedReelByYoutubeId } from '../services/reelsPersistenceService';
import {
  canonicalizeProductTitle,
  enforceRealisticUSDPrice,
  formatDeliveryEstimateTR,
  getBestOffer,
  getSellerTrustScore,
  getStockStatus,
} from '../utils/pricing';
import { saveRegionPreference } from '../utils/regionPricing';
import { matchProductAtPoint, matchProductAtTimestamp } from '../utils/visualMatcher';

const STORAGE_KEY = 'comflu_global_en_v8';
const THEME_STORAGE_KEY = 'comflu_theme_v1';

export type ThemeMode = 'dark' | 'light';

export interface ActiveScanLock {
  videoId: string;
  phase: 'locking' | 'locked';
  tapX: number;
  tapY: number;
  lockX: number;
  lockY: number;
  productId: string;
  matchScore: number;
}

export interface CreatorMetrics {
  totalViews: number;
  productScans: number;
  storeClicks: number;
  estimatedRevenue: number;
  publishedCount: number;
}

export interface PublishCreatorVideoInput {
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
}

interface PersistedSlice {
  bag: BagItem[];
  likedVideoIds: string[];
  followedCreators: string[];
  customCommentsByVideoId: Record<string, VideoComment[]>;
  seenIntro: boolean;
}

interface ComfluState {
  videos: VideoPost[];
  creatorVideos: CreatorPublishedVideo[];
  isSyncingFeed: boolean;
  activeCategory: CategoryFilter;
  activeVideoId: string;
  currentTime: number;
  selectedProductId: string | null;
  scanLock: ActiveScanLock | null;
  sortBy: SortOption;
  inStockOnly: boolean;
  bag: BagItem[];
  likedVideoIds: string[];
  followedCreators: string[];
  customCommentsByVideoId: Record<string, VideoComment[]>;
  seenIntro: boolean;
  introModalOpen: boolean;
  aboutModalOpen: boolean;
  waitlistModal: { open: boolean; source: string };
  activeCreatorHandle: string | null;
  activeTab: BottomTab;
  detailsSheetOpen: boolean;
  commentsVideoId: string | null;
  cameraResult: CameraScanResult | null;
  pendingFrameScan: PendingFrameScan | null;
  toasts: ToastMessage[];
  region: ProductRegion;
  theme: ThemeMode;
  welcomeOpen: boolean;
  howToUseOpen: boolean;
  howToUseTab: 'howto' | 'about';
  profileOpen: boolean;
  userProfile: ComfluUserProfile;
}

type Action =
  | { type: 'SET_CATEGORY'; category: CategoryFilter }
  | { type: 'SET_REGION'; region: ProductRegion }
  | { type: 'SET_THEME'; theme: ThemeMode }
  | { type: 'SET_WELCOME_OPEN'; open: boolean }
  | { type: 'SET_HOWTO_OPEN'; open: boolean; tab?: 'howto' | 'about' }
  | { type: 'SET_PROFILE_OPEN'; open: boolean }
  | { type: 'SET_USER_PROFILE'; profile: ComfluUserProfile }
  | { type: 'SET_ACTIVE_VIDEO'; videoId: string }
  | { type: 'SET_CURRENT_TIME'; time: number }
  | { type: 'SELECT_PRODUCT'; productId: string; lock?: ActiveScanLock | null }
  | { type: 'SET_SCAN_LOCK'; lock: ActiveScanLock | null }
  | { type: 'SET_SORT'; sortBy: SortOption }
  | { type: 'TOGGLE_IN_STOCK_ONLY' }
  | { type: 'SET_TAB'; tab: BottomTab }
  | { type: 'SET_DETAILS_SHEET_OPEN'; open: boolean }
  | { type: 'SET_COMMENTS_VIDEO'; videoId: string | null }
  | { type: 'SET_ACTIVE_CREATOR'; handle: string | null }
  | { type: 'TOGGLE_FOLLOW_CREATOR'; handle: string }
  | { type: 'SET_INTRO_MODAL_OPEN'; open: boolean; markSeen?: boolean }
  | { type: 'SET_ABOUT_MODAL_OPEN'; open: boolean }
  | { type: 'SET_WAITLIST_MODAL'; open: boolean; source?: string }
  | { type: 'SET_CAMERA_RESULT'; result: CameraScanResult | null }
  | { type: 'LAUNCH_FRAME_SCAN'; frame: PendingFrameScan }
  | { type: 'CLEAR_PENDING_FRAME_SCAN' }
  | { type: 'ADD_TO_BAG'; item: BagItem }
  | { type: 'REMOVE_FROM_BAG'; id: string }
  | { type: 'TOGGLE_LIKE_VIDEO'; videoId: string }
  | { type: 'ADD_COMMENT'; videoId: string; author: string; text: string }
  | { type: 'TOGGLE_LIKE_COMMENT'; videoId: string; commentId: string }
  | { type: 'ADD_CREATOR_VIDEOS'; entries: Array<{ creatorVideo: CreatorPublishedVideo; post: VideoPost }> }
  | { type: 'DELETE_CREATOR_VIDEO'; id: string }
  | { type: 'OPEN_VIDEO_IN_FEED'; videoId: string }
  | { type: 'SET_SYNCING_FEED'; syncing: boolean }
  | { type: 'APPLY_SYNCED_VIDEOS'; videos: VideoPost[] }
  | { type: 'INCREMENT_CREATOR_METRIC'; videoId: string; field: 'viewsCount' | 'scansCount' | 'clicksCount' }
  | { type: 'PUSH_TOAST'; toast: ToastMessage }
  | { type: 'DISMISS_TOAST'; id: string };

function sanitizeBagItem(raw: BagItem): BagItem {
  const cleanName = canonicalizeProductTitle(raw.productName);
  const rawPrice =
    raw.currency === 'TRY' && raw.price > 400 ? raw.price / 36.2 : Number(raw.price) || 0;
  const realisticPrice = enforceRealisticUSDPrice(cleanName, rawPrice);
  const safeShipping =
    raw.currency === 'TRY' && raw.shippingCost > 50
      ? Math.round(raw.shippingCost / 36.2)
      : Math.max(0, Number(raw.shippingCost) || 0);
  const cleanVariant = raw.variant
    ? raw.variant.replace(/^Featured on\s+/i, 'Videoda: ')
    : undefined;

  return {
    ...raw,
    productName: cleanName,
    variant: cleanVariant,
    store: String(raw.store || 'Amazon').replace(/\s+TR$/i, ''),
    price: realisticPrice,
    currency: 'USD',
    shippingCost: safeShipping,
    deliveryEstimate: formatDeliveryEstimateTR(raw.deliveryEstimate),
  };
}

function loadPersistedState(): PersistedSlice {
  const empty: PersistedSlice = {
    bag: [],
    likedVideoIds: [],
    followedCreators: [],
    customCommentsByVideoId: {},
    seenIntro: true,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    const rawBag = Array.isArray(parsed.bag) ? parsed.bag : [];
    return {
      bag: rawBag.map(sanitizeBagItem),
      likedVideoIds: Array.isArray(parsed.likedVideoIds) ? parsed.likedVideoIds : [],
      followedCreators: Array.isArray(parsed.followedCreators) ? parsed.followedCreators : [],
      customCommentsByVideoId:
        parsed.customCommentsByVideoId && typeof parsed.customCommentsByVideoId === 'object'
          ? parsed.customCommentsByVideoId
          : {},
      seenIntro: true,
    };
  } catch {
    return empty;
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function hydrateVideosWithSocialState(
  videos: VideoPost[],
  persisted: Pick<PersistedSlice, 'customCommentsByVideoId' | 'likedVideoIds'>
): VideoPost[] {
  return videos.map((video) => {
    const savedComments = persisted.customCommentsByVideoId[video.id] || [];
    const existingIds = new Set(video.comments.map((c) => c.id));
    const uniqueSaved = savedComments.filter((c) => !existingIds.has(c.id));
    const isLiked = persisted.likedVideoIds.includes(video.id);

    return {
      ...video,
      likesCount: isLiked ? video.likesCount + 1 : video.likesCount,
      comments: [...uniqueSaved, ...video.comments],
    };
  });
}

function getInitialState(): ComfluState {
  const persisted = loadPersistedState();
  const creatorVideos = loadCreatorPublishedVideos();
  const creatorPosts = creatorVideos.map(creatorItemToVideoPost);
  const mergedVideos = hydrateVideosWithSocialState(
    [...creatorPosts, ...INITIAL_VIDEOS],
    persisted
  );

  const firstVideo = mergedVideos[0];

  return {
    videos: mergedVideos,
    creatorVideos,
    isSyncingFeed: false,
    activeCategory: 'All',
    activeVideoId: firstVideo?.id ?? '',
    currentTime: 0,
    selectedProductId: firstVideo?.taggedProducts[0]?.id ?? null,
    scanLock: null,
    sortBy: 'lowest-price',
    inStockOnly: false,
    bag: persisted.bag,
    likedVideoIds: persisted.likedVideoIds,
    followedCreators: persisted.followedCreators,
    customCommentsByVideoId: persisted.customCommentsByVideoId,
    seenIntro: true,
    introModalOpen: false,
    aboutModalOpen: false,
    waitlistModal: { open: false, source: 'Erken Erişim' },
    activeCreatorHandle: null,
    activeTab: 'reels',
    detailsSheetOpen: false,
    commentsVideoId: null,
    cameraResult: null,
    pendingFrameScan: null,
    toasts: [],
    region: 'GLOBAL',
    theme: loadInitialTheme(),
    // Login removed for now; Welcome ("Nasıl Kullanılır + Biz Kimiz? + Gizlilik Politikası") auto-opens on EVERY launch
    welcomeOpen: false,
    howToUseOpen: true,
    howToUseTab: 'howto',
    profileOpen: false,
    userProfile: { name: 'Misafir', provider: 'guest' },
  };
}

function filterVideosByCategory(videos: VideoPost[], category: CategoryFilter): VideoPost[] {
  if (category === 'All') return videos;
  return videos.filter(
    (v) =>
      v.category === category ||
      v.taggedProducts.some((p) => p.category === category)
  );
}

function reducer(state: ComfluState, action: Action): ComfluState {
  switch (action.type) {
    case 'SET_REGION':
      return { ...state, region: 'GLOBAL' };
    case 'SET_THEME':
      return { ...state, theme: action.theme };
    case 'SET_WELCOME_OPEN':
      return { ...state, welcomeOpen: action.open };
    case 'SET_HOWTO_OPEN':
      return {
        ...state,
        howToUseOpen: action.open,
        howToUseTab: action.tab ?? (action.open ? state.howToUseTab : 'howto'),
      };
    case 'SET_PROFILE_OPEN':
      return { ...state, profileOpen: action.open };
    case 'SET_USER_PROFILE':
      return { ...state, userProfile: action.profile };
    case 'SET_CATEGORY': {
      const nextList = filterVideosByCategory(state.videos, action.category);
      const firstMatch = nextList[0];
      return {
        ...state,
        activeCategory: action.category,
        activeVideoId: firstMatch?.id ?? '',
        currentTime: 0,
        selectedProductId: firstMatch?.taggedProducts[0]?.id ?? null,
        scanLock: null,
        detailsSheetOpen: false,
      };
    }
    case 'SET_ACTIVE_VIDEO': {
      if (action.videoId === state.activeVideoId) return state;
      const target = state.videos.find((v) => v.id === action.videoId);
      const updatedCreatorVideos = state.creatorVideos.map((cv) =>
        cv.id === action.videoId ? { ...cv, viewsCount: (cv.viewsCount || 0) + 1 } : cv
      );
      return {
        ...state,
        creatorVideos: updatedCreatorVideos,
        activeVideoId: action.videoId,
        currentTime: 0,
        selectedProductId: target?.taggedProducts[0]?.id ?? null,
        scanLock: null,
      };
    }
    case 'SET_CURRENT_TIME':
      return { ...state, currentTime: action.time };
    case 'SELECT_PRODUCT':
      return {
        ...state,
        selectedProductId: action.productId,
        scanLock: action.lock !== undefined ? action.lock : state.scanLock,
      };
    case 'SET_SCAN_LOCK':
      return { ...state, scanLock: action.lock };
    case 'SET_SORT':
      return { ...state, sortBy: action.sortBy };
    case 'TOGGLE_IN_STOCK_ONLY':
      return { ...state, inStockOnly: !state.inStockOnly };
    case 'SET_TAB':
      return {
        ...state,
        activeTab: action.tab,
        detailsSheetOpen: action.tab !== 'reels' ? false : state.detailsSheetOpen,
        activeCreatorHandle: action.tab !== 'reels' ? null : state.activeCreatorHandle,
      };
    case 'SET_DETAILS_SHEET_OPEN': {
      const currentFiltered = filterVideosByCategory(state.videos, state.activeCategory);
      const ensuredVideo =
        currentFiltered.find((v) => v.id === state.activeVideoId) ??
        currentFiltered[0] ??
        state.videos[0];
      const ensuredProductId =
        state.selectedProductId ?? ensuredVideo?.taggedProducts[0]?.id ?? null;
      return {
        ...state,
        activeVideoId: ensuredVideo?.id ?? state.activeVideoId,
        selectedProductId: ensuredProductId,
        detailsSheetOpen: action.open,
      };
    }
    case 'SET_COMMENTS_VIDEO':
      return { ...state, commentsVideoId: action.videoId };
    case 'SET_ACTIVE_CREATOR':
      return { ...state, activeCreatorHandle: action.handle };
    case 'TOGGLE_FOLLOW_CREATOR': {
      const exists = state.followedCreators.includes(action.handle);
      return {
        ...state,
        followedCreators: exists
          ? state.followedCreators.filter((h) => h !== action.handle)
          : [...state.followedCreators, action.handle],
      };
    }
    case 'SET_INTRO_MODAL_OPEN':
      return {
        ...state,
        introModalOpen: action.open,
        seenIntro: action.markSeen ? true : state.seenIntro,
      };
    case 'SET_ABOUT_MODAL_OPEN':
      return {
        ...state,
        aboutModalOpen: action.open,
      };
    case 'SET_WAITLIST_MODAL':
      return {
        ...state,
        waitlistModal: {
          open: action.open,
          source: action.source ?? state.waitlistModal.source,
        },
      };
    case 'SET_CAMERA_RESULT':
      return { ...state, cameraResult: action.result };
    case 'LAUNCH_FRAME_SCAN':
      return {
        ...state,
        activeTab: 'camera',
        detailsSheetOpen: false,
        cameraResult: null,
        pendingFrameScan: action.frame,
      };
    case 'CLEAR_PENDING_FRAME_SCAN':
      return { ...state, pendingFrameScan: null };
    case 'ADD_TO_BAG': {
      const exists = state.bag.some(
        (b) => b.productId === action.item.productId && b.store === action.item.store
      );
      if (exists) return state;
      return { ...state, bag: [action.item, ...state.bag] };
    }
    case 'REMOVE_FROM_BAG':
      return { ...state, bag: state.bag.filter((b) => b.id !== action.id) };
    case 'TOGGLE_LIKE_VIDEO': {
      const isLiked = state.likedVideoIds.includes(action.videoId);
      return {
        ...state,
        likedVideoIds: isLiked
          ? state.likedVideoIds.filter((id) => id !== action.videoId)
          : [...state.likedVideoIds, action.videoId],
        videos: state.videos.map((v) =>
          v.id === action.videoId
            ? { ...v, likesCount: Math.max(0, v.likesCount + (isLiked ? -1 : 1)) }
            : v
        ),
      };
    }
    case 'ADD_COMMENT': {
      const newComment: VideoComment = {
        id: `cmt-${Date.now()}`,
        author: action.author,
        handle: `@${action.author.toLowerCase().replace(/[^a-z0-9]/g, '') || 'misafir'}`,
        text: action.text,
        createdAt: 'Az önce',
        likes: 0,
      };
      const prevSaved = state.customCommentsByVideoId[action.videoId] || [];
      return {
        ...state,
        customCommentsByVideoId: {
          ...state.customCommentsByVideoId,
          [action.videoId]: [newComment, ...prevSaved],
        },
        videos: state.videos.map((v) =>
          v.id === action.videoId
            ? { ...v, comments: [newComment, ...v.comments] }
            : v
        ),
      };
    }
    case 'TOGGLE_LIKE_COMMENT':
      return {
        ...state,
        videos: state.videos.map((v) =>
          v.id === action.videoId
            ? {
                ...v,
                comments: v.comments.map((c) =>
                  c.id === action.commentId
                    ? {
                        ...c,
                        likedByMe: !c.likedByMe,
                        likes: c.likes + (c.likedByMe ? -1 : 1),
                      }
                    : c
                ),
              }
            : v
        ),
      };
    case 'ADD_CREATOR_VIDEOS': {
      const newCreators = action.entries.map((e) => e.creatorVideo);
      const newPosts = action.entries.map((e) => e.post);
      const incomingYtIds = new Set(
        newPosts.map((p) => p.youtubeId).filter((id): id is string => Boolean(id))
      );
      const filteredExistingCreators = state.creatorVideos.filter(
        (cv) => !cv.youtubeId || !incomingYtIds.has(cv.youtubeId)
      );
      const filteredExistingVideos = state.videos.filter(
        (v) => !v.youtubeId || !incomingYtIds.has(v.youtubeId)
      );
      return {
        ...state,
        creatorVideos: [...newCreators, ...filteredExistingCreators],
        videos: [...newPosts, ...filteredExistingVideos],
      };
    }
    case 'DELETE_CREATOR_VIDEO': {
      const removed = state.creatorVideos.find((v) => v.id === action.id);
      if (removed?.youtubeId) {
        removeLocalPersistedReelByYoutubeId(removed.youtubeId);
      }
      if (removed?.videoUrl?.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(removed.videoUrl);
        } catch {
          // ignore
        }
      }
      const nextCreatorVideos = state.creatorVideos.filter((v) => v.id !== action.id);
      const nextVideos = state.videos.filter((v) => v.id !== action.id);
      const fallbackActive =
        state.activeVideoId === action.id ? nextVideos[0]?.id ?? '' : state.activeVideoId;
      const fallbackTarget = nextVideos.find((v) => v.id === fallbackActive);
      return {
        ...state,
        creatorVideos: nextCreatorVideos,
        videos: nextVideos,
        activeVideoId: fallbackActive,
        selectedProductId:
          state.activeVideoId === action.id
            ? fallbackTarget?.taggedProducts[0]?.id ?? null
            : state.selectedProductId,
        scanLock: state.activeVideoId === action.id ? null : state.scanLock,
      };
    }
    case 'OPEN_VIDEO_IN_FEED': {
      const target = state.videos.find((v) => v.id === action.videoId);
      const firstProd = target?.taggedProducts[0];
      return {
        ...state,
        activeCategory: 'All',
        activeTab: 'reels',
        activeVideoId: action.videoId,
        currentTime: 0,
        selectedProductId: firstProd?.id ?? null,
        detailsSheetOpen: false,
        scanLock: null,
      };
    }
    case 'SET_SYNCING_FEED':
      return { ...state, isSyncingFeed: action.syncing };
    case 'APPLY_SYNCED_VIDEOS': {
      const hydrated = hydrateVideosWithSocialState(action.videos, {
        customCommentsByVideoId: state.customCommentsByVideoId,
        likedVideoIds: state.likedVideoIds,
      });
      const currentFiltered = filterVideosByCategory(hydrated, state.activeCategory);
      const stillExists = currentFiltered.some((v) => v.id === state.activeVideoId);
      const nextActive = stillExists ? state.activeVideoId : currentFiltered[0]?.id ?? '';
      const activeTarget = hydrated.find((v) => v.id === nextActive);
      return {
        ...state,
        videos: hydrated,
        isSyncingFeed: false,
        activeVideoId: nextActive,
        selectedProductId: activeTarget?.taggedProducts[0]?.id ?? null,
      };
    }
    case 'INCREMENT_CREATOR_METRIC': {
      const hasMatch = state.creatorVideos.some((cv) => cv.id === action.videoId);
      if (!hasMatch) return state;
      return {
        ...state,
        creatorVideos: state.creatorVideos.map((cv) =>
          cv.id === action.videoId
            ? { ...cv, [action.field]: (cv[action.field] || 0) + 1 }
            : cv
        ),
      };
    }
    case 'PUSH_TOAST':
      return { ...state, toasts: [...state.toasts.slice(-2), action.toast] };
    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}

interface ComfluContextValue {
  state: ComfluState;
  filteredVideos: VideoPost[];
  activeVideo: VideoPost | null;
  selectedProduct: TaggedProduct | null;
  bagCount: number;
  isSyncingFeed: boolean;
  creatorMetrics: CreatorMetrics;
  syncFeed: (silent?: boolean) => Promise<void>;
  setRegion: (region: ProductRegion) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setWelcomeOpen: (open: boolean) => void;
  completeWelcome: (profile?: ComfluUserProfile, triggerHowTo?: boolean) => void;
  setHowToUseOpen: (open: boolean, tab?: 'howto' | 'about') => void;
  dismissHowToUse: () => void;
  setProfileOpen: (open: boolean) => void;
  setActiveCategory: (category: CategoryFilter) => void;
  setActiveVideo: (videoId: string) => void;
  setCurrentTime: (time: number) => void;
  selectProduct: (productId: string) => void;
  scanAtPoint: (videoId: string, tapX: number, tapY: number, openSheet?: boolean) => void;
  scanActiveItem: (videoId: string, liveTime?: number, openSheet?: boolean) => void;
  clearScanLock: () => void;
  setSortBy: (sortBy: SortOption) => void;
  toggleInStockOnly: () => void;
  setActiveTab: (tab: BottomTab) => void;
  setDetailsSheetOpen: (open: boolean) => void;
  setCommentsVideoId: (videoId: string | null) => void;
  setActiveCreatorHandle: (handle: string | null) => void;
  toggleFollowCreator: (handle: string, creatorName?: string) => void;
  isFollowingCreator: (handle: string) => boolean;
  setIntroModalOpen: (open: boolean, markSeen?: boolean) => void;
  setAboutModalOpen: (open: boolean) => void;
  openWaitlistModal: (source?: string) => void;
  closeWaitlistModal: () => void;
  setCameraResult: (result: CameraScanResult | null) => void;
  launchFrameScan: (
    imageDataUrl: string,
    hint?: string,
    sourceVideoId?: string,
    fallbackProduct?: TaggedProduct
  ) => void;
  launchQueryScan: (
    queryHint: string,
    snapshotUrl?: string,
    sourceVideoId?: string,
    fallbackProduct?: TaggedProduct,
    fallbackCaption?: string
  ) => void;
  clearPendingFrameScan: () => void;
  addProductToBag: (
    product: Pick<
      TaggedProduct,
      'id' | 'name' | 'brand' | 'variant' | 'imageUrl' | 'focalPoint' | 'offers' | 'priceUpdatedAt'
    >,
    offer?: StoreOffer,
    videoId?: string
  ) => void;
  addCustomItemToBag: (item: Omit<BagItem, 'id' | 'addedAt'>) => void;
  removeFromBag: (id: string) => void;
  isInBag: (productId: string) => boolean;
  toggleLikeVideo: (videoId: string) => void;
  addComment: (videoId: string, author: string, text: string) => void;
  toggleLikeComment: (videoId: string, commentId: string) => void;
  publishCreatorVideo: (input: PublishCreatorVideoInput) => CreatorPublishedVideo;
  publishBulkCreatorVideos: (inputs: PublishCreatorVideoInput[]) => CreatorPublishedVideo[];
  deleteCreatorVideo: (id: string) => void;
  openVideoInFeed: (videoId: string) => void;
  recordStoreClick: (videoId?: string) => void;
  pushToast: (
    title: string,
    description?: string,
    tone?: ToastMessage['tone'],
    action?: { actionLabel: string; onAction: () => void }
  ) => void;
  dismissToast: (id: string) => void;
}

const ComfluContext = createContext<ComfluContextValue | null>(null);

export const ComfluProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, getInitialState);
  const scanTimerRef = useRef<number | null>(null);

  // Sync Tailwind v4 `.dark` class and browser theme-color cleanly
  useEffect(() => {
    try {
      const isDark = state.theme === 'dark';
      document.documentElement.classList.toggle('dark', isDark);
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', isDark ? '#070709' : '#F5F5F7');
      }
    } catch {
      // ignore
    }
  }, [state.theme]);

  useEffect(() => {
    try {
      const slice: PersistedSlice = {
        bag: state.bag,
        likedVideoIds: state.likedVideoIds,
        followedCreators: state.followedCreators,
        customCommentsByVideoId: state.customCommentsByVideoId,
        seenIntro: state.seenIntro,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slice));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    state.bag,
    state.likedVideoIds,
    state.followedCreators,
    state.customCommentsByVideoId,
    state.seenIntro,
  ]);

  useEffect(() => {
    saveCreatorPublishedVideos(state.creatorVideos);
  }, [state.creatorVideos]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      tone: ToastMessage['tone'] = 'default',
      action?: { actionLabel: string; onAction: () => void }
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      dispatch({
        type: 'PUSH_TOAST',
        toast: {
          id,
          title,
          description,
          tone,
          actionLabel: action?.actionLabel,
          onAction: action?.onAction,
        },
      });
      window.setTimeout(() => {
        dispatch({ type: 'DISMISS_TOAST', id });
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    dispatch({ type: 'DISMISS_TOAST', id });
  }, []);

  const syncFeed = useCallback(
    async (silent = false) => {
      dispatch({ type: 'SET_SYNCING_FEED', syncing: true });
      try {
        const existingCreatorPosts = state.creatorVideos.map(creatorItemToVideoPost);
        const result = await syncDiscoveryFeed({
          existingCreatorPosts,
          shuffleFallback: !silent,
        });
        dispatch({ type: 'APPLY_SYNCED_VIDEOS', videos: result.videos });
        if (!silent) {
          pushToast(
            'Akış Yenilendi',
            `${result.videos.length} doğrulanmış video güncel USD fiyatlarla hazır.`,
            'emerald'
          );
        }
      } catch {
        dispatch({ type: 'SET_SYNCING_FEED', syncing: false });
      }
    },
    [pushToast, state.creatorVideos]
  );

  // Silent auto-sync on mount so published automation reels (/api/reels) & remote feeds load automatically
  useEffect(() => {
    void syncFeed(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredVideos = useMemo(
    () => filterVideosByCategory(state.videos, state.activeCategory),
    [state.videos, state.activeCategory]
  );

  const activeVideo = useMemo(() => {
    return (
      filteredVideos.find((v) => v.id === state.activeVideoId) ??
      filteredVideos[0] ??
      state.videos[0] ??
      null
    );
  }, [filteredVideos, state.videos, state.activeVideoId]);

  const selectedProduct = useMemo(() => {
    if (!activeVideo) return null;
    return (
      activeVideo.taggedProducts.find((p) => p.id === state.selectedProductId) ??
      activeVideo.taggedProducts[0] ??
      null
    );
  }, [activeVideo, state.selectedProductId]);

  const creatorMetrics: CreatorMetrics = useMemo(() => {
    const totalViews = state.creatorVideos.reduce((acc, v) => acc + (v.viewsCount || 0), 0);
    const productScans = state.creatorVideos.reduce((acc, v) => acc + (v.scansCount || 0), 0);
    const storeClicks = state.creatorVideos.reduce((acc, v) => acc + (v.clicksCount || 0), 0);
    const estimatedRevenue = state.creatorVideos.reduce((acc, v) => {
      const commissionPerClick = Math.max(0.85, Number((v.price * 0.045).toFixed(2)));
      return acc + (v.clicksCount || 0) * commissionPerClick;
    }, 0);
    return {
      totalViews,
      productScans,
      storeClicks,
      estimatedRevenue: Number(estimatedRevenue.toFixed(2)),
      publishedCount: state.creatorVideos.length,
    };
  }, [state.creatorVideos]);

  const runVisualLock = useCallback(
    (
      videoId: string,
      tapX: number,
      tapY: number,
      lockX: number,
      lockY: number,
      product: TaggedProduct,
      matchScore: number,
      openSheet = false
    ) => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);

      dispatch({ type: 'SET_ACTIVE_VIDEO', videoId });
      dispatch({ type: 'INCREMENT_CREATOR_METRIC', videoId, field: 'scansCount' });
      dispatch({
        type: 'SET_SCAN_LOCK',
        lock: {
          videoId,
          phase: 'locking',
          tapX,
          tapY,
          lockX,
          lockY,
          productId: product.id,
          matchScore,
        },
      });

      scanTimerRef.current = window.setTimeout(() => {
        dispatch({
          type: 'SELECT_PRODUCT',
          productId: product.id,
          lock: {
            videoId,
            phase: 'locked',
            tapX: lockX,
            tapY: lockY,
            lockX,
            lockY,
            productId: product.id,
            matchScore,
          },
        });

        if (openSheet) {
          dispatch({ type: 'SET_DETAILS_SHEET_OPEN', open: true });
        }

        const best = getBestOffer(product.offers);
        pushToast(
          `Ürün Eşleşti · ${product.brand}`,
          best ? `${canonicalizeProductTitle(product.name)} · En İyi Fiyat: ${best.store}` : product.name,
          'emerald'
        );
      }, 360);
    },
    [pushToast]
  );

  const scanAtPoint = useCallback(
    (videoId: string, tapX: number, tapY: number, openSheet = true) => {
      const targetVideo = state.videos.find((v) => v.id === videoId);
      if (!targetVideo) return;
      const match = matchProductAtPoint(targetVideo, tapX, tapY);
      if (!match) return;
      runVisualLock(
        videoId,
        tapX,
        tapY,
        match.lockX,
        match.lockY,
        match.product,
        match.matchScore,
        openSheet
      );
    },
    [state.videos, runVisualLock]
  );

  const scanActiveItem = useCallback(
    (videoId: string, liveTime?: number, openSheet = true) => {
      const targetVideo = state.videos.find((v) => v.id === videoId);
      if (!targetVideo) return;
      const timeToUse = typeof liveTime === 'number' ? liveTime : state.currentTime;
      const currentlyLockedId =
        state.scanLock?.videoId === videoId && state.scanLock.phase === 'locked'
          ? state.scanLock.productId
          : null;
      const match = matchProductAtTimestamp(targetVideo, timeToUse, currentlyLockedId);
      if (!match) return;
      runVisualLock(
        videoId,
        match.lockX,
        match.lockY,
        match.lockX,
        match.lockY,
        match.product,
        match.matchScore,
        openSheet
      );
    },
    [state.videos, state.currentTime, state.scanLock, runVisualLock]
  );

  const selectProduct = useCallback(
    (productId: string) => {
      const target = activeVideo?.taggedProducts.find((p) => p.id === productId);
      if (target && activeVideo && state.scanLock?.videoId === activeVideo.id) {
        const cx = target.hotspot.x + target.hotspot.width / 2;
        const cy = target.hotspot.y + target.hotspot.height / 2;
        dispatch({
          type: 'SELECT_PRODUCT',
          productId,
          lock: {
            videoId: activeVideo.id,
            phase: 'locked',
            tapX: cx,
            tapY: cy,
            lockX: cx,
            lockY: cy,
            productId: target.id,
            matchScore: target.confidence,
          },
        });
      } else {
        dispatch({ type: 'SELECT_PRODUCT', productId });
      }
    },
    [activeVideo, state.scanLock]
  );

  const launchFrameScan = useCallback(
    (
      imageDataUrl: string,
      hint?: string,
      sourceVideoId?: string,
      fallbackProduct?: TaggedProduct
    ) => {
      if (sourceVideoId) {
        dispatch({ type: 'INCREMENT_CREATOR_METRIC', videoId: sourceVideoId, field: 'scansCount' });
      }
      dispatch({
        type: 'LAUNCH_FRAME_SCAN',
        frame: {
          id: Date.now(),
          imageDataUrl,
          hint,
          fallbackProduct,
        },
      });
    },
    []
  );

  const launchQueryScan = useCallback(
    (
      queryHint: string,
      snapshotUrl?: string,
      sourceVideoId?: string,
      fallbackProduct?: TaggedProduct,
      fallbackCaption?: string
    ) => {
      if (sourceVideoId) {
        dispatch({ type: 'INCREMENT_CREATOR_METRIC', videoId: sourceVideoId, field: 'scansCount' });
      }
      dispatch({
        type: 'LAUNCH_FRAME_SCAN',
        frame: {
          id: Date.now(),
          queryHint,
          snapshotUrl,
          fallbackProduct,
          fallbackCaption,
        },
      });
    },
    []
  );

  const clearPendingFrameScan = useCallback(() => {
    dispatch({ type: 'CLEAR_PENDING_FRAME_SCAN' });
  }, []);

  const toggleFollowCreator = useCallback(
    (handle: string, creatorName?: string) => {
      const alreadyFollowing = state.followedCreators.includes(handle);
      dispatch({ type: 'TOGGLE_FOLLOW_CREATOR', handle });
      pushToast(
        alreadyFollowing ? 'Takipten Çıkıldı' : 'Takip Ediliyor',
        creatorName ? `${creatorName} (${handle})` : handle,
        alreadyFollowing ? 'default' : 'brand'
      );
    },
    [state.followedCreators, pushToast]
  );

  const isFollowingCreator = useCallback(
    (handle: string) => state.followedCreators.includes(handle),
    [state.followedCreators]
  );

  const addProductToBag = useCallback(
    (
      product: Pick<
        TaggedProduct,
        'id' | 'name' | 'brand' | 'variant' | 'imageUrl' | 'focalPoint' | 'offers' | 'priceUpdatedAt'
      >,
      offer?: StoreOffer,
      videoId?: string
    ) => {
      const chosenOffer = offer ?? getBestOffer(product.offers);
      if (!chosenOffer) return;

      const cleanName = canonicalizeProductTitle(product.name);
      const realisticPrice = enforceRealisticUSDPrice(cleanName, chosenOffer.price);
      const cleanStore = String(chosenOffer.store || 'Amazon').replace(/\s+TR$/i, '');

      const bagItem: BagItem = sanitizeBagItem({
        id: `${product.id}-${cleanStore}`,
        productId: product.id,
        videoId,
        productName: cleanName,
        brand: product.brand,
        variant: product.variant,
        imageUrl: product.imageUrl,
        focalPoint: product.focalPoint,
        store: cleanStore,
        price: realisticPrice,
        currency: 'USD',
        shippingCost: chosenOffer.shippingCost || 0,
        deliveryEstimate: formatDeliveryEstimateTR(
          chosenOffer.deliveryEstimate,
          chosenOffer.deliveryDays
        ),
        stockStatus: getStockStatus(chosenOffer),
        sellerTrustScore: getSellerTrustScore(chosenOffer),
        url: chosenOffer.url,
        addedAt: new Date().toISOString(),
        priceUpdatedAt: product.priceUpdatedAt || new Date().toISOString(),
      });

      dispatch({ type: 'ADD_TO_BAG', item: bagItem });
      pushToast('Kaydedilenlere Eklendi', `${cleanName} · ${cleanStore}`, 'brand');
    },
    [pushToast]
  );

  const addCustomItemToBag = useCallback(
    (item: Omit<BagItem, 'id' | 'addedAt'>) => {
      const cleanName = canonicalizeProductTitle(item.productName);
      const bagItem: BagItem = sanitizeBagItem({
        ...item,
        productName: cleanName,
        currency: 'USD',
        id: `${item.productId}-${item.store}`,
        addedAt: new Date().toISOString(),
        priceUpdatedAt: item.priceUpdatedAt || new Date().toISOString(),
      });
      dispatch({ type: 'ADD_TO_BAG', item: bagItem });
      pushToast('Kaydedilenlere Eklendi', `${bagItem.productName} · ${bagItem.store}`, 'brand');
    },
    [pushToast]
  );

  const isInBag = useCallback(
    (productId: string) => state.bag.some((b) => b.productId === productId),
    [state.bag]
  );

  const openVideoInFeed = useCallback((videoId: string) => {
    dispatch({ type: 'OPEN_VIDEO_IN_FEED', videoId });
  }, []);

  const buildCreatorEntry = (input: PublishCreatorVideoInput, idx = 0) => {
    const id = `creator-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    const cleanProd = canonicalizeProductTitle(input.productName || input.title);
    const realisticPrice = enforceRealisticUSDPrice(cleanProd, input.price, input.category);
    const creatorVideo: CreatorPublishedVideo = {
      id,
      youtubeId: input.youtubeId,
      videoUrl: input.videoUrl,
      posterUrl: input.posterUrl,
      title: cleanProd,
      channelName: input.channelName,
      category: input.category,
      productName: cleanProd,
      matchType: input.matchType,
      store: input.store,
      price: realisticPrice,
      storeUrl: input.storeUrl,
      isAffiliateSponsored: input.isAffiliateSponsored,
      createdAt: new Date().toISOString(),
      viewsCount: 1,
      scansCount: 1,
      clicksCount: 0,
    };

    const post = creatorItemToVideoPost(creatorVideo);
    return { creatorVideo, post };
  };

  const publishCreatorVideo = useCallback(
    (input: PublishCreatorVideoInput): CreatorPublishedVideo => {
      const entry = buildCreatorEntry(input, 0);
      dispatch({ type: 'ADD_CREATOR_VIDEOS', entries: [entry] });
      pushToast(
        'Akışta Yayınlandı',
        `${entry.creatorVideo.productName} canlı akışa eklendi.`,
        'emerald',
        {
          actionLabel: 'Akışta Gör',
          onAction: () =>
            dispatch({ type: 'OPEN_VIDEO_IN_FEED', videoId: entry.creatorVideo.id }),
        }
      );
      return entry.creatorVideo;
    },
    [pushToast]
  );

  const publishBulkCreatorVideos = useCallback(
    (inputs: PublishCreatorVideoInput[]): CreatorPublishedVideo[] => {
      if (inputs.length === 0) return [];
      const entries = inputs.map((inp, idx) => buildCreatorEntry(inp, idx));
      dispatch({ type: 'ADD_CREATOR_VIDEOS', entries });
      const firstId = entries[0].creatorVideo.id;
      pushToast(
        `${entries.length} Video Akışa Eklendi`,
        entries.length === 1
          ? entries[0].creatorVideo.productName
          : `${entries[0].creatorVideo.productName} ve ${entries.length - 1} ürün daha`,
        'emerald',
        {
          actionLabel: 'Akışta Gör',
          onAction: () => dispatch({ type: 'OPEN_VIDEO_IN_FEED', videoId: firstId }),
        }
      );
      return entries.map((e) => e.creatorVideo);
    },
    [pushToast]
  );

  const deleteCreatorVideo = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_CREATOR_VIDEO', id });
      pushToast('Video Kaldırıldı', 'Creator Studio ve canlı akıştan silindi.', 'default');
    },
    [pushToast]
  );

  const recordStoreClick = useCallback((videoId?: string) => {
    if (!videoId) return;
    dispatch({ type: 'INCREMENT_CREATOR_METRIC', videoId, field: 'clicksCount' });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    dispatch({ type: 'SET_THEME', theme });
  }, []);

  const toggleTheme = useCallback(() => {
    dispatch({ type: 'SET_THEME', theme: state.theme === 'dark' ? 'light' : 'dark' });
  }, [state.theme]);

  const value: ComfluContextValue = {
    state,
    filteredVideos,
    activeVideo,
    selectedProduct,
    bagCount: state.bag.length,
    isSyncingFeed: state.isSyncingFeed,
    creatorMetrics,
    syncFeed,
    setRegion: (region) => {
      saveRegionPreference(region);
      dispatch({ type: 'SET_REGION', region });
    },
    setTheme,
    toggleTheme,
    setWelcomeOpen: (open) => dispatch({ type: 'SET_WELCOME_OPEN', open }),
    completeWelcome: () => {
      try {
        localStorage.setItem('comflu_legal_accepted', 'true');
      } catch {
        // ignore
      }
      dispatch({ type: 'SET_WELCOME_OPEN', open: false });
      dispatch({ type: 'SET_HOWTO_OPEN', open: false });
    },
    setHowToUseOpen: (open, tab) => dispatch({ type: 'SET_HOWTO_OPEN', open, tab }),
    dismissHowToUse: () => {
      try {
        localStorage.setItem('comflu_legal_accepted', 'true');
      } catch {
        // ignore
      }
      dispatch({ type: 'SET_HOWTO_OPEN', open: false });
    },
    setProfileOpen: (open) => dispatch({ type: 'SET_PROFILE_OPEN', open }),
    setActiveCategory: (category) => dispatch({ type: 'SET_CATEGORY', category }),
    setActiveVideo: (videoId) => dispatch({ type: 'SET_ACTIVE_VIDEO', videoId }),
    setCurrentTime: (time) => dispatch({ type: 'SET_CURRENT_TIME', time }),
    selectProduct,
    scanAtPoint,
    scanActiveItem,
    clearScanLock: () => dispatch({ type: 'SET_SCAN_LOCK', lock: null }),
    setSortBy: (sortBy) => dispatch({ type: 'SET_SORT', sortBy }),
    toggleInStockOnly: () => dispatch({ type: 'TOGGLE_IN_STOCK_ONLY' }),
    setActiveTab: (tab) => dispatch({ type: 'SET_TAB', tab }),
    setDetailsSheetOpen: (open) => dispatch({ type: 'SET_DETAILS_SHEET_OPEN', open }),
    setCommentsVideoId: (videoId) => dispatch({ type: 'SET_COMMENTS_VIDEO', videoId }),
    setActiveCreatorHandle: (handle) => dispatch({ type: 'SET_ACTIVE_CREATOR', handle }),
    toggleFollowCreator,
    isFollowingCreator,
    setIntroModalOpen: (open, markSeen) =>
      dispatch({ type: 'SET_INTRO_MODAL_OPEN', open, markSeen }),
    setAboutModalOpen: (open) => dispatch({ type: 'SET_ABOUT_MODAL_OPEN', open }),
    openWaitlistModal: (source = 'Erken Erişim') =>
      dispatch({ type: 'SET_WAITLIST_MODAL', open: true, source }),
    closeWaitlistModal: () => dispatch({ type: 'SET_WAITLIST_MODAL', open: false }),
    setCameraResult: (result) => dispatch({ type: 'SET_CAMERA_RESULT', result }),
    launchFrameScan,
    launchQueryScan,
    clearPendingFrameScan,
    addProductToBag,
    addCustomItemToBag,
    removeFromBag: (id) => dispatch({ type: 'REMOVE_FROM_BAG', id }),
    isInBag,
    toggleLikeVideo: (videoId) => dispatch({ type: 'TOGGLE_LIKE_VIDEO', videoId }),
    addComment: (videoId, author, text) =>
      dispatch({ type: 'ADD_COMMENT', videoId, author, text }),
    toggleLikeComment: (videoId, commentId) =>
      dispatch({ type: 'TOGGLE_LIKE_COMMENT', videoId, commentId }),
    publishCreatorVideo,
    publishBulkCreatorVideos,
    deleteCreatorVideo,
    openVideoInFeed,
    recordStoreClick,
    pushToast,
    dismissToast,
  };

  return <ComfluContext.Provider value={value}>{children}</ComfluContext.Provider>;
};

export function useComflu(): ComfluContextValue {
  const ctx = useContext(ComfluContext);
  if (!ctx) throw new Error('useComflu must be used inside ComfluProvider');
  return ctx;
}
