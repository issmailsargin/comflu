import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlusCircle, Sparkles } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { VideoPost } from '../../types/commerce';
import {
  isYouTubeVideoBroken,
  markYouTubeVideoBroken,
} from '../../services/youtubeFeedService';
import { VideoSlide } from './VideoSlide';
import { ProductBottomSheet } from './ProductBottomSheet';
import { DesktopPricePanel } from './DesktopPricePanel';

interface InfiniteSlideEntry {
  instanceKey: string;
  video: VideoPost;
  cycleIndex: number;
}

function createShuffledCycle(source: VideoPost[], avoidFirstId?: string): VideoPost[] {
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
    activeVideo,
    setActiveCategory,
    setActiveVideo,
    setActiveTab,
  } = useComflu();

  const [brokenYtIds, setBrokenYtIds] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(true);

  const baseVideos = useMemo(() => {
    const brokenSet = new Set(brokenYtIds);
    return filteredVideos.filter(
      (v) => !v.youtubeId || (!brokenSet.has(v.youtubeId) && !isYouTubeVideoBroken(v.youtubeId))
    );
  }, [filteredVideos, brokenYtIds]);

  const currentReel = activeVideo ?? baseVideos[0] ?? state.videos[0] ?? null;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const wheelLockUntilRef = useRef<number>(0);

  const [infiniteSlides, setInfiniteSlides] = useState<InfiniteSlideEntry[]>([]);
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

  // Reset feed cleanly to index 0 and autoplay immediately on category switch or video list update
  useEffect(() => {
    if (baseVideos.length === 0) {
      setInfiniteSlides([]);
      setActiveInstanceKey('');
      return;
    }

    const cycle0: InfiniteSlideEntry[] = baseVideos.map((video, idx) => ({
      instanceKey: `${video.id}__c0_${idx}`,
      video,
      cycleIndex: 0,
    }));

    const lastId = cycle0[cycle0.length - 1]?.video.id;
    const cycle1Videos = createShuffledCycle(baseVideos, lastId);
    const cycle1: InfiniteSlideEntry[] = cycle1Videos.map((video, idx) => ({
      instanceKey: `${video.id}__c1_${idx}`,
      video,
      cycleIndex: 1,
    }));

    const combined = [...cycle0, ...cycle1];
    setInfiniteSlides(combined);

    const firstEntry = combined[0];
    if (firstEntry) {
      setActiveInstanceKey(firstEntry.instanceKey);
      setActiveVideo(firstEntry.video.id);
    }

    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [baseSignature]);

  const appendInfiniteCycle = useCallback(() => {
    if (baseVideos.length === 0) return;
    setInfiniteSlides((prev) => {
      const nextCycleIdx = prev.length > 0 ? prev[prev.length - 1].cycleIndex + 1 : 0;
      const lastId = prev[prev.length - 1]?.video.id;
      const shuffled = createShuffledCycle(baseVideos, lastId);
      const nextEntries: InfiniteSlideEntry[] = shuffled.map((video, idx) => ({
        instanceKey: `${video.id}__c${nextCycleIdx}_${idx}`,
        video,
        cycleIndex: nextCycleIdx,
      }));
      return [...prev, ...nextEntries];
    });
  }, [baseVideos]);

  const activeSlideIndex = useMemo(() => {
    const idx = infiniteSlides.findIndex((s) => s.instanceKey === activeInstanceKey);
    if (idx !== -1) return idx;
    const byVideo = infiniteSlides.findIndex((s) => s.video.id === state.activeVideoId);
    return Math.max(0, byVideo);
  }, [infiniteSlides, activeInstanceKey, state.activeVideoId]);

  // IntersectionObserver (threshold: 0.75) for instant autoplay on swipe + endless cycle append
  useEffect(() => {
    const container = containerRef.current;
    if (!container || infiniteSlides.length === 0) return;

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
        const idxAttr = Number(bestEntry.target.getAttribute('data-slide-index'));
        if (instKey) {
          setActiveInstanceKey(instKey);
        }
        if (vidId) {
          setActiveVideo(vidId);
        } else if (currentReel?.id) {
          setActiveVideo(currentReel.id);
        }
        if (!Number.isNaN(idxAttr) && idxAttr >= infiniteSlides.length - 3) {
          appendInfiniteCycle();
        }
      },
      { root: container, threshold: [0.75] }
    );

    slideRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [infiniteSlides, setActiveVideo, appendInfiniteCycle, currentReel]);

  // Keep programmatic video jump in sync (e.g., from Creator Studio "Akışta Aç")
  const lastSyncedVideoId = useRef<string>(state.activeVideoId);
  useEffect(() => {
    if (state.activeVideoId && state.activeVideoId !== lastSyncedVideoId.current) {
      lastSyncedVideoId.current = state.activeVideoId;
      const currentEntry = infiniteSlides.find((s) => s.instanceKey === activeInstanceKey);
      if (currentEntry?.video.id === state.activeVideoId) return;

      const targetEntry = infiniteSlides.find((s) => s.video.id === state.activeVideoId);
      if (targetEntry) {
        setActiveInstanceKey(targetEntry.instanceKey);
        const el = slideRefs.current.get(targetEntry.instanceKey);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [state.activeVideoId, infiniteSlides, activeInstanceKey]);

  const scrollToSlideIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(infiniteSlides.length - 1, index));
      const target = infiniteSlides[clamped];
      if (!target) return;
      lastSyncedVideoId.current = target.video.id;
      setActiveInstanceKey(target.instanceKey);
      setActiveVideo(target.video.id);
      const el = slideRefs.current.get(target.instanceKey);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });

      if (clamped >= infiniteSlides.length - 3) {
        appendInfiniteCycle();
      }
    },
    [infiniteSlides, setActiveVideo, appendInfiniteCycle]
  );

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
        infiniteSlides.length <= 1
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
      if (nextIndex < 0 || nextIndex >= infiniteSlides.length) return;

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
      infiniteSlides.length,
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
        state.waitlistModal.open
      ) {
        return;
      }
      if (e.key === 'ArrowDown' && activeSlideIndex < infiniteSlides.length - 1) {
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
    infiniteSlides.length,
    scrollToSlideIndex,
    state.activeTab,
    state.commentsVideoId,
    state.howToUseOpen,
    state.introModalOpen,
    state.aboutModalOpen,
    state.waitlistModal.open,
  ]);

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 items-center justify-center gap-6 overflow-hidden bg-[#F5F5F7] transition-colors duration-250 dark:bg-[#070709] md:px-4">
      {/* Centered Pure Instagram Reels Vertical Scroll-Snap Stage (strictly 100dvh, zero center clutter) */}
      <div className="relative h-[100dvh] min-h-[100dvh] w-full max-w-[520px] shrink-0 overflow-hidden">
        {baseVideos.length === 0 ? (
          <div className="flex h-[100dvh] min-h-[100dvh] w-full items-center justify-center p-6 pt-28 pb-24">
            <div className="w-full max-w-sm rounded-3xl border border-black/[0.08] bg-white p-6 text-center shadow-[0_20px_50px_rgba(15,23,42,0.1)] dark:border-white/[0.09] dark:bg-[#111216] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB]/12 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#3B82F6]">
                <Sparkles className="h-5 w-5" />
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-[#0B0B0F] dark:text-white">
                Bu kategoride henüz video yok
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                Tüm videoları keşfet veya İçerik Stüdyosu üzerinden yeni Reels ekle.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  className="h-10 flex-1 touch-manipulation rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs font-semibold text-[#0B0B0F] transition-all ease-comflu hover:bg-black/[0.06] active:scale-[0.96] dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-white dark:hover:bg-white/[0.08]"
                >
                  Tüm Videolar
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('post')}
                  className="flex h-10 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-[#0B0B0F] px-3 text-xs font-semibold text-white transition-all ease-comflu hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-zinc-100"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>İçerik Stüdyosu</span>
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
            {infiniteSlides.map((slide, idx) => {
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
