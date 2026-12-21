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
  SortOption,
  StoreOffer,
  TaggedProduct,
  ToastMessage,
  VideoComment,
  VideoPost,
} from '../types/commerce';
import { INITIAL_VIDEOS } from '../data/catalog';
import { getBestOffer, getSellerTrustScore, getStockStatus } from '../utils/pricing';
import { matchProductAtPoint, matchProductAtTimestamp } from '../utils/visualMatcher';

const STORAGE_KEY = 'comflu_global_en_v7';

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

interface PersistedSlice {
  userVideos: VideoPost[];
  bag: BagItem[];
  likedVideoIds: string[];
  followedCreators: string[];
  customCommentsByVideoId: Record<string, VideoComment[]>;
  seenIntro: boolean;
}

interface ComfluState {
  videos: VideoPost[];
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
  toasts: ToastMessage[];
}

type Action =
  | { type: 'SET_CATEGORY'; category: CategoryFilter }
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
  | { type: 'ADD_TO_BAG'; item: BagItem }
  | { type: 'REMOVE_FROM_BAG'; id: string }
  | { type: 'TOGGLE_LIKE_VIDEO'; videoId: string }
  | { type: 'ADD_COMMENT'; videoId: string; author: string; text: string }
  | { type: 'TOGGLE_LIKE_COMMENT'; videoId: string; commentId: string }
  | { type: 'ADD_VIDEO_POST'; video: VideoPost }
  | { type: 'PUSH_TOAST'; toast: ToastMessage }
  | { type: 'DISMISS_TOAST'; id: string };

function loadPersistedState(): PersistedSlice {
  const empty: PersistedSlice = {
    userVideos: [],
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
    return {
      userVideos: Array.isArray(parsed.userVideos) ? parsed.userVideos : [],
      bag: Array.isArray(parsed.bag) ? parsed.bag : [],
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

function getInitialState(): ComfluState {
  const persisted = loadPersistedState();
  const mergedVideos = [...persisted.userVideos, ...INITIAL_VIDEOS].map((video) => {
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

  const firstVideo = mergedVideos[0];

  return {
    videos: mergedVideos,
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
    waitlistModal: { open: false, source: 'Early Access' },
    activeCreatorHandle: null,
    activeTab: 'reels',
    detailsSheetOpen: false,
    commentsVideoId: null,
    cameraResult: null,
    toasts: [],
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
    case 'SET_CATEGORY': {
      const nextList = filterVideosByCategory(state.videos, action.category);
      const firstMatch = nextList[0] ?? state.videos[0];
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
      return {
        ...state,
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
    case 'SET_DETAILS_SHEET_OPEN':
      return { ...state, detailsSheetOpen: action.open };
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
        handle: `@${action.author.toLowerCase().replace(/[^a-z0-9]/g, '') || 'guest'}`,
        text: action.text,
        createdAt: 'Just now',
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
    case 'ADD_VIDEO_POST': {
      const firstProd = action.video.taggedProducts[0];
      return {
        ...state,
        videos: [action.video, ...state.videos],
        activeCategory: 'All',
        activeVideoId: action.video.id,
        currentTime: 0,
        selectedProductId: firstProd?.id ?? null,
        activeTab: 'reels',
        detailsSheetOpen: false,
        scanLock: firstProd
          ? {
              videoId: action.video.id,
              phase: 'locked',
              tapX: firstProd.hotspot.x + firstProd.hotspot.width / 2,
              tapY: firstProd.hotspot.y + firstProd.hotspot.height / 2,
              lockX: firstProd.hotspot.x + firstProd.hotspot.width / 2,
              lockY: firstProd.hotspot.y + firstProd.hotspot.height / 2,
              productId: firstProd.id,
              matchScore: firstProd.confidence,
            }
          : null,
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
  publishVideoPost: (video: VideoPost) => void;
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const ComfluContext = createContext<ComfluContextValue | null>(null);

export const ComfluProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, getInitialState);
  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const userVideos = state.videos
        .filter((v) => v.isUserCreated)
        .map((v) => ({
          ...v,
          videoUrl: v.videoUrl?.startsWith('blob:') ? undefined : v.videoUrl,
        }));
      const slice: PersistedSlice = {
        userVideos,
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
    state.videos,
    state.bag,
    state.likedVideoIds,
    state.followedCreators,
    state.customCommentsByVideoId,
    state.seenIntro,
  ]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'default') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      dispatch({ type: 'PUSH_TOAST', toast: { id, title, description, tone } });
      window.setTimeout(() => {
        dispatch({ type: 'DISMISS_TOAST', id });
      }, 3000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    dispatch({ type: 'DISMISS_TOAST', id });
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
          `AI Match · ${product.brand}`,
          best ? `${product.name} · Best Price on ${best.store}` : product.name,
          'emerald'
        );
      }, 420);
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

  const toggleFollowCreator = useCallback(
    (handle: string, creatorName?: string) => {
      const alreadyFollowing = state.followedCreators.includes(handle);
      dispatch({ type: 'TOGGLE_FOLLOW_CREATOR', handle });
      pushToast(
        alreadyFollowing ? 'Unfollowed' : 'Following',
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

      const bagItem: BagItem = {
        id: `${product.id}-${chosenOffer.store}`,
        productId: product.id,
        videoId,
        productName: product.name,
        brand: product.brand,
        variant: product.variant,
        imageUrl: product.imageUrl,
        focalPoint: product.focalPoint,
        store: chosenOffer.store,
        price: chosenOffer.price,
        shippingCost: chosenOffer.shippingCost,
        deliveryEstimate: chosenOffer.deliveryEstimate,
        stockStatus: getStockStatus(chosenOffer),
        sellerTrustScore: getSellerTrustScore(chosenOffer),
        url: chosenOffer.url,
        addedAt: new Date().toISOString(),
        priceUpdatedAt: product.priceUpdatedAt || new Date().toISOString(),
      };

      dispatch({ type: 'ADD_TO_BAG', item: bagItem });
      pushToast('Saved to Bag', `${product.name} · ${chosenOffer.store}`, 'brand');
    },
    [pushToast]
  );

  const addCustomItemToBag = useCallback(
    (item: Omit<BagItem, 'id' | 'addedAt'>) => {
      const bagItem: BagItem = {
        ...item,
        id: `${item.productId}-${item.store}`,
        addedAt: new Date().toISOString(),
        priceUpdatedAt: item.priceUpdatedAt || new Date().toISOString(),
      };
      dispatch({ type: 'ADD_TO_BAG', item: bagItem });
      pushToast('Saved to Bag', `${item.productName} · ${item.store}`, 'brand');
    },
    [pushToast]
  );

  const isInBag = useCallback(
    (productId: string) => state.bag.some((b) => b.productId === productId),
    [state.bag]
  );

  const publishVideoPost = useCallback(
    (video: VideoPost) => {
      dispatch({ type: 'ADD_VIDEO_POST', video });
      pushToast('Reel Published', `${video.title} is now live in Discover.`, 'emerald');
    },
    [pushToast]
  );

  const value: ComfluContextValue = {
    state,
    filteredVideos,
    activeVideo,
    selectedProduct,
    bagCount: state.bag.length,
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
    openWaitlistModal: (source = 'Early Access') =>
      dispatch({ type: 'SET_WAITLIST_MODAL', open: true, source }),
    closeWaitlistModal: () => dispatch({ type: 'SET_WAITLIST_MODAL', open: false }),
    setCameraResult: (result) => dispatch({ type: 'SET_CAMERA_RESULT', result }),
    addProductToBag,
    addCustomItemToBag,
    removeFromBag: (id) => dispatch({ type: 'REMOVE_FROM_BAG', id }),
    isInBag,
    toggleLikeVideo: (videoId) => dispatch({ type: 'TOGGLE_LIKE_VIDEO', videoId }),
    addComment: (videoId, author, text) =>
      dispatch({ type: 'ADD_COMMENT', videoId, author, text }),
    toggleLikeComment: (videoId, commentId) =>
      dispatch({ type: 'TOGGLE_LIKE_COMMENT', videoId, commentId }),
    publishVideoPost,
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
