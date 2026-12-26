import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronUp, ChevronDown, RefreshCw, PlusCircle, Sparkles } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { CategoryFilter, VideoPost } from '../../types/commerce';
import { VideoSlide } from './VideoSlide';
import { ProductBottomSheet } from './ProductBottomSheet';

const CATEGORIES: CategoryFilter[] = ['All', 'Tech', 'Gadgets', 'Beauty', 'Fashion'];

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
    isSyncingFeed,
    syncFeed,
    setActiveCategory,
    setActiveVideo,
    setActiveTab,
  } = useComflu();
  const baseVideos = filteredVideos;
  const currentReel = activeVideo ?? baseVideos[0] ?? state.videos[0] ?? null;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const [infiniteSlides, setInfiniteSlides] = useState<InfiniteSlideEntry[]>([]);
  const [activeInstanceKey, setActiveInstanceKey] = useState<string>('');

  const baseSignature = useMemo(
    () => `${state.activeCategory}:${baseVideos.map((v) => v.id).join(',')}`,
    [state.activeCategory, baseVideos]
  );

  // Reset / initialize first cycle + buffer second cycle whenever base list or category changes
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

    const matchingFirst =
      cycle0.find((entry) => entry.video.id === state.activeVideoId) ?? combined[0];
    if (matchingFirst) {
      setActiveInstanceKey(matchingFirst.instanceKey);
    }
  }, [baseSignature]);

  const appendInfiniteCycle = useCallback(() => {
    if (baseVideos.length === 0) return;
    setInfiniteSlides((prev) => {
      const nextCycleIdx =
        prev.length > 0 ? prev[prev.length - 1].cycleIndex + 1 : 0;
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

  const baseActiveDotIndex =
    baseVideos.length > 0 ? activeSlideIndex % baseVideos.length : 0;

  // IntersectionObserver (threshold: 0.5) picking the most visible Reel & appending endless cycle
  useEffect(() => {
    const container = containerRef.current;
    if (!container || infiniteSlides.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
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
      { root: container, threshold: [0.5, 0.75] }
    );

    slideRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [infiniteSlides, setActiveVideo, appendInfiniteCycle, currentReel]);

  // Keep programmatic video jump ("Open in Feed", category reset, studio publish) in sync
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
      const target = infiniteSlides[index];
      if (!target) return;
      lastSyncedVideoId.current = target.video.id;
      setActiveInstanceKey(target.instanceKey);
      setActiveVideo(target.video.id);
      const el = slideRefs.current.get(target.instanceKey);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });

      if (index >= infiniteSlides.length - 3) {
        appendInfiniteCycle();
      }
    },
    [infiniteSlides, setActiveVideo, appendInfiniteCycle]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        state.activeTab !== 'reels' ||
        state.commentsVideoId ||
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
    state.introModalOpen,
    state.aboutModalOpen,
    state.waitlistModal.open,
  ]);

  return (
    <div className="relative h-[100dvh] min-h-[100dvh] w-full shrink-0 overflow-hidden bg-[#F8FAFC]">
      {/* Pure-White Category Filter Bar + Sync New Videos pinned cleanly below TopHeader */}
      <div className="absolute inset-x-0 top-14 z-20 shrink-0 border-b border-slate-100 bg-white/95 px-3 py-2">
        <div className="no-scrollbar mx-auto flex max-w-3xl items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {CATEGORIES.map((category) => {
              const active = state.activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setActiveCategory(category);
                    if (containerRef.current) {
                      containerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`shrink-0 touch-manipulation rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                    active
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'bg-slate-100/90 text-slate-600 hover:bg-slate-200/80 hover:text-slate-950'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => syncFeed()}
            disabled={isSyncingFeed}
            aria-label="Sync New Videos"
            className="inline-flex shrink-0 touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-600 active:scale-95 disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 text-blue-600 ${isSyncingFeed ? 'animate-spin' : ''}`} />
            <span className="whitespace-nowrap">
              {isSyncingFeed ? 'Syncing...' : 'Sync New Videos'}
            </span>
          </button>
        </div>
      </div>

      {/* Infinite Vertical Scroll-Snap Discovery Stage locked strictly to 100dvh */}
      <div className="relative h-[100dvh] min-h-[100dvh] w-full shrink-0 overflow-hidden">
        {baseVideos.length === 0 ? (
          <div className="flex h-[100dvh] min-h-[100dvh] w-full items-center justify-center p-6 pt-28 pb-24">
            <div className="w-full max-w-sm rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Sparkles className="h-5 w-5" />
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-slate-950">
                No {state.activeCategory} videos yet
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Sync verified Reels or paste {state.activeCategory} Shorts links directly inside
                Creator Studio.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  className="h-10 flex-1 touch-manipulation rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  View All Videos
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('post')}
                  className="flex h-10 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Creator Studio</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="no-scrollbar relative h-[100dvh] min-h-[100dvh] w-full shrink-0 snap-y snap-mandatory overflow-y-scroll scroll-smooth overscroll-y-contain"
          >
            {infiniteSlides.map((slide, idx) => (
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
                />
              </div>
            ))}
          </div>
        )}

        {/* Floating Desktop/Tablet Vertical Navigation Controls */}
        {baseVideos.length > 1 && (
          <div className="absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => scrollToSlideIndex(Math.max(0, activeSlideIndex - 1))}
              disabled={activeSlideIndex <= 0}
              aria-label="Previous video"
              className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-700 shadow-sm transition-all duration-200 hover:border-slate-300 hover:text-slate-950 active:scale-95 disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-1 py-1">
              {baseVideos.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => scrollToSlideIndex(idx)}
                  aria-label={`Video ${idx + 1}`}
                  className={`touch-manipulation rounded-full transition-all duration-300 ${
                    idx === baseActiveDotIndex
                      ? 'h-4 w-1.5 bg-slate-950'
                      : 'h-1.5 w-1.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                scrollToSlideIndex(Math.min(infiniteSlides.length - 1, activeSlideIndex + 1))
              }
              aria-label="Next video"
              className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-700 shadow-sm transition-all duration-200 hover:border-slate-300 hover:text-slate-950 active:scale-95"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Portaled z-[9999] Price Analysis Overlay (renders cleanly in document.body) */}
      <ProductBottomSheet />
    </div>
  );
};
