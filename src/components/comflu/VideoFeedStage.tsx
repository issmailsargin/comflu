import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, PlusCircle, Shuffle, Sparkles } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useLocale } from '../../context/LocaleContext';
import { localizeCategory } from '../../i18n/translations';
import { CategoryFilter, VideoPost } from '../../types/commerce';
import {
  isYouTubeVideoBroken,
  markYouTubeVideoBroken,
} from '../../services/youtubeFeedService';
import { VideoSlide } from './VideoSlide';
import { ProductBottomSheet } from './ProductBottomSheet';
import { DesktopPricePanel } from './DesktopPricePanel';

const END_SLIDE_KEY = '__comflu_end_of_feed__';

const QUICK_CATEGORY_IDS: CategoryFilter[] = ['All', 'Tech', 'Fashion', 'Beauty', 'Gadgets'];

interface FeedSlideEntry {
  instanceKey: string;
  video: VideoPost;
}

function createShuffledOrder(source: VideoPost[], avoidFirstId?: string): VideoPost[] {
  if (source.length <= 1) return [...source];
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (avoidFirstId && copy[0]?.id === avoidFirstId && copy.length > 1) {
    const swapIdx = copy.length - 1;
    [copy[0], copy[swapIdx]] = [copy[swapIdx], copy[0]];
  }
  return copy;
}

export const VideoFeedStage: React.FC = () => {
  const {
    state,
    filteredVideos,
    setActiveCategory,
    setActiveVideo,
    setActiveTab,
  } = useComflu();
  const { language, isRTL, settingsOpen, t } = useLocale();

  const [brokenYtIds, setBrokenYtIds] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(true);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const baseVideos = useMemo(() => {
    const brokenSet = new Set(brokenYtIds);
    return filteredVideos.filter(
      (v) => !v.youtubeId || (!brokenSet.has(v.youtubeId) && !isYouTubeVideoBroken(v.youtubeId))
    );
  }, [filteredVideos, brokenYtIds]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const wheelLockUntilRef = useRef<number>(0);

  const [slides, setSlides] = useState<FeedSlideEntry[]>([]);
  const [activeInstanceKey, setActiveInstanceKey] = useState<string>('');

  const baseSignature = useMemo(
    () => `${state.activeCategory}:${baseVideos.map((v) => v.id).join(',')}`,
    [state.activeCategory, baseVideos]
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  // Silently filter out and skip any unavailable or embed-blocked YouTube video
  const handleVideoUnavailable = useCallback((youtubeId: string) => {
    markYouTubeVideoBroken(youtubeId);
    setBrokenYtIds((prev) => (prev.includes(youtubeId) ? prev : [...prev, youtubeId]));
  }, []);

  // Build single-pass unique feed (zero repetitive short looping) and snap to index 0 on reset
  useEffect(() => {
    if (baseVideos.length === 0) {
      setSlides([]);
      setActiveInstanceKey('');
      return;
    }

    const ordered =
      shuffleSeed > 0 ? createShuffledOrder(baseVideos, slides[0]?.video.id) : baseVideos;

    const nextSlides: FeedSlideEntry[] = ordered.map((video, idx) => ({
      instanceKey: `${video.id}__s${shuffleSeed}_${idx}`,
      video,
    }));

    setSlides(nextSlides);

    // If a specific activeVideoId was explicitly requested (e.g., jumping from Creator Studio), preserve it
    const requestedEntry = nextSlides.find((s) => s.video.id === state.activeVideoId);
    const initialEntry = shuffleSeed === 0 && requestedEntry ? requestedEntry : nextSlides[0];

    if (initialEntry) {
      setActiveInstanceKey(initialEntry.instanceKey);
      setActiveVideo(initialEntry.video.id);
    }

    if (containerRef.current) {
      if (initialEntry === nextSlides[0]) {
        containerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        window.requestAnimationFrame(() => {
          const el = slideRefs.current.get(initialEntry.instanceKey);
          if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseSignature, shuffleSeed]);

  const totalSnapCount = slides.length > 0 ? slides.length + 1 : 0; // +1 for clean End-of-Feed slide

  const activeSlideIndex = useMemo(() => {
    if (activeInstanceKey === END_SLIDE_KEY) return slides.length;
    const idx = slides.findIndex((s) => s.instanceKey === activeInstanceKey);
    if (idx !== -1) return idx;
    const byVideo = slides.findIndex((s) => s.video.id === state.activeVideoId);
    return Math.max(0, byVideo);
  }, [slides, activeInstanceKey, state.activeVideoId]);

  // IntersectionObserver (threshold: 0.75) for instant autoplay on swipe & clean end-of-feed detection
  useEffect(() => {
    const container = containerRef.current;
    if (!container || slides.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.75) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }

        if (!bestEntry) return;
        const instKey = bestEntry.target.getAttribute('data-instance-key');
        const vidId = bestEntry.target.getAttribute('data-video-id');
        if (instKey) {
          setActiveInstanceKey(instKey);
        }
        if (vidId) {
          setActiveVideo(vidId);
        }
      },
      { root: container, threshold: [0.75] }
    );

    slideRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [slides, setActiveVideo]);

  // Keep programmatic video jump in sync (e.g., from Creator Studio "Akışta Aç")
  const lastSyncedVideoId = useRef<string>(state.activeVideoId);
  useEffect(() => {
    if (state.activeVideoId && state.activeVideoId !== lastSyncedVideoId.current) {
      lastSyncedVideoId.current = state.activeVideoId;
      const currentEntry = slides.find((s) => s.instanceKey === activeInstanceKey);
      if (currentEntry?.video.id === state.activeVideoId) return;

      const targetEntry = slides.find((s) => s.video.id === state.activeVideoId);
      if (targetEntry) {
        setActiveInstanceKey(targetEntry.instanceKey);
        const el = slideRefs.current.get(targetEntry.instanceKey);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [state.activeVideoId, slides, activeInstanceKey]);

  const scrollToSlideIndex = useCallback(
    (index: number) => {
      if (totalSnapCount === 0) return;
      const clamped = Math.max(0, Math.min(totalSnapCount - 1, index));

      if (clamped === slides.length) {
        setActiveInstanceKey(END_SLIDE_KEY);
        const endEl = slideRefs.current.get(END_SLIDE_KEY);
        if (endEl) endEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const target = slides[clamped];
      if (!target) return;
      lastSyncedVideoId.current = target.video.id;
      setActiveInstanceKey(target.instanceKey);
      setActiveVideo(target.video.id);
      const el = slideRefs.current.get(target.instanceKey);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [slides, totalSnapCount, setActiveVideo]
  );

  const handleShuffleRestart = useCallback(() => {
    setShuffleSeed((prev) => prev + 1);
  }, []);

  // Smooth PC mouse wheel / trackpad snap (1 clean slide per flick, never interferes with touch)
  const handleWheelSnap = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (
        state.activeTab !== 'reels' ||
        state.detailsSheetOpen ||
        state.commentsVideoId ||
        state.howToUseOpen ||
        state.introModalOpen ||
        state.aboutModalOpen ||
        state.waitlistModal.open ||
        settingsOpen ||
        totalSnapCount <= 1
      ) {
        return;
      }

      if (Math.abs(e.deltaY) < 22) return;

      const now = Date.now();
      if (now < wheelLockUntilRef.current) {
        e.preventDefault();
        return;
      }

      const direction = e.deltaY > 0 ? 1 : -1;
      const nextIndex = activeSlideIndex + direction;
      if (nextIndex < 0 || nextIndex >= totalSnapCount) return;

      e.preventDefault();
      wheelLockUntilRef.current = now + 380;
      scrollToSlideIndex(nextIndex);
    },
    [
      state.activeTab,
      state.detailsSheetOpen,
      state.commentsVideoId,
      state.howToUseOpen,
      state.introModalOpen,
      state.aboutModalOpen,
      state.waitlistModal.open,
      settingsOpen,
      totalSnapCount,
      activeSlideIndex,
      scrollToSlideIndex,
    ]
  );

  // ArrowUp / ArrowDown keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        state.activeTab !== 'reels' ||
        state.commentsVideoId ||
        state.howToUseOpen ||
        state.introModalOpen ||
        state.aboutModalOpen ||
        state.waitlistModal.open ||
        settingsOpen
      ) {
        return;
      }
      if (e.key === 'ArrowDown' && activeSlideIndex < totalSnapCount - 1) {
        e.preventDefault();
        scrollToSlideIndex(activeSlideIndex + 1);
      } else if (e.key === 'ArrowUp' && activeSlideIndex > 0) {
        e.preventDefault();
        scrollToSlideIndex(activeSlideIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSlideIndex,
    totalSnapCount,
    scrollToSlideIndex,
    state.activeTab,
    state.commentsVideoId,
    state.howToUseOpen,
    state.introModalOpen,
    state.aboutModalOpen,
    state.waitlistModal.open,
    settingsOpen,
  ]);

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 items-center justify-center gap-6 overflow-hidden bg-[#F5F5F7] transition-colors duration-250 dark:bg-[#070709] md:px-4">
      {/* Centered Pure Instagram Reels Vertical Scroll-Snap Stage (strictly 100dvh, zero center clutter) */}
      <div className="relative h-[100dvh] min-h-[100dvh] w-full max-w-[520px] shrink-0 overflow-hidden">
        {baseVideos.length === 0 ? (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="flex h-[100dvh] min-h-[100dvh] w-full items-center justify-center p-6 pt-28 pb-24"
          >
            <div className="w-full max-w-sm rounded-3xl border border-black/[0.08] bg-white p-6 text-center shadow-[0_20px_50px_rgba(15,23,42,0.1)] dark:border-white/[0.09] dark:bg-[#111216] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB]/12 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#3B82F6]">
                <Sparkles className="h-5 w-5" />
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-[#0B0B0F] dark:text-white">
                {t('emptyCategoryTitle')}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                {t('emptyCategoryDesc')}
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  className="h-10 flex-1 touch-manipulation rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs font-semibold text-[#0B0B0F] transition-all ease-comflu hover:bg-black/[0.06] active:scale-[0.96] dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-white dark:hover:bg-white/[0.08]"
                >
                  {t('allVideos')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('post')}
                  className="flex h-10 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B0B0F] px-3 text-xs font-semibold text-white transition-all ease-comflu hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-zinc-100"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>{t('studioTitle')}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={containerRef}
            onWheel={handleWheelSnap}
            className="no-scrollbar relative h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-y snap-mandatory overflow-y-scroll overscroll-y-contain [-webkit-overflow-scrolling:touch]"
          >
            {slides.map((slide, idx) => {
              // 60FPS Virtualization: ONLY currentIndex - 1, currentIndex, and currentIndex + 1 mount active iframes
              const shouldMountMedia = Math.abs(idx - activeSlideIndex) <= 1;

              return (
                <div
                  key={slide.instanceKey}
                  data-instance-key={slide.instanceKey}
                  data-video-id={slide.video.id}
                  data-slide-index={idx}
                  ref={(node) => {
                    if (node) slideRefs.current.set(slide.instanceKey, node);
                    else slideRefs.current.delete(slide.instanceKey);
                  }}
                  className="relative h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always overflow-hidden"
                >
                  <VideoSlide
                    video={slide.video}
                    isActive={slide.instanceKey === activeInstanceKey}
                    shouldMountMedia={shouldMountMedia}
                    isMuted={isMuted}
                    onToggleMute={handleToggleMute}
                    onUnavailable={handleVideoUnavailable}
                  />
                </div>
              );
            })}

            {/* Clean End-of-Feed Slide (replaces repetitive short looping) */}
            <div
              key={END_SLIDE_KEY}
              data-instance-key={END_SLIDE_KEY}
              data-slide-index={slides.length}
              ref={(node) => {
                if (node) slideRefs.current.set(END_SLIDE_KEY, node);
                else slideRefs.current.delete(END_SLIDE_KEY);
              }}
              className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-start snap-always items-center justify-center overflow-hidden p-6 pt-24 pb-28"
            >
              <div
                dir={isRTL ? 'rtl' : 'ltr'}
                className="w-full max-w-sm rounded-[28px] border border-black/[0.08] bg-white/95 p-6 text-center shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur-xl dark:border-white/[0.1] dark:bg-[#111216]/95 dark:shadow-[0_28px_72px_rgba(0,0,0,0.75)]"
              >
                <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-[#059669]/12 text-[#059669] dark:bg-emerald-500/15 dark:text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>

                <h2 className="mt-4 font-display text-lg font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
                  {t('endOfFeedTitle')}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                  {t('endOfFeedDesc', { count: slides.length })}
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleShuffleRestart}
                    className="btn-sheen ease-comflu flex h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#0B1226] px-4 text-xs font-semibold text-white shadow-[0_10px_26px_rgba(11,18,38,0.2)] transition-all hover:bg-[#2563EB] active:scale-[0.97] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>{t('shuffleRestart')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('post')}
                    className="ease-comflu flex h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl border border-black/[0.1] bg-[#F5F5F7] px-4 text-xs font-semibold text-[#0B0B0F] transition-all hover:bg-black/[0.06] active:scale-[0.97] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/[0.1]"
                  >
                    <PlusCircle className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                    <span>{t('addNewShorts')}</span>
                  </button>
                </div>

                {/* Quick Category Explorer */}
                <div className="mt-5 border-t border-black/[0.07] pt-4 dark:border-white/[0.08]">
                  <p className="mb-2.5 text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
                    {t('exploreCategories')}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {QUICK_CATEGORY_IDS.map((catId) => (
                      <button
                        key={catId}
                        type="button"
                        onClick={() => {
                          setShuffleSeed(0);
                          setActiveCategory(catId);
                          if (containerRef.current) {
                            containerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className={`ease-comflu rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all active:scale-[0.96] ${
                          state.activeCategory === catId
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F5F5F7] text-[#52525B] hover:text-[#0B0B0F] dark:bg-white/[0.05] dark:text-[#9CA3AF] dark:hover:text-white'
                        }`}
                      >
                        {localizeCategory(language, catId)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Wide Desktop Live Price Analysis Side Panel (xl+, never shrinks 9:16 Reels) */}
      <DesktopPricePanel />

      {/* Portaled z-[9999] Price Analysis Overlay (renders cleanly in document.body) */}
      <ProductBottomSheet />
    </div>
  );
};
