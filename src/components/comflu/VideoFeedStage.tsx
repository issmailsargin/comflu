import React, { useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown, RefreshCw, PlusCircle, Sparkles } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { CategoryFilter } from '../../types/commerce';
import { VideoSlide } from './VideoSlide';
import { ProductBottomSheet } from './ProductBottomSheet';

const CATEGORIES: CategoryFilter[] = ['All', 'Tech', 'Gadgets', 'Beauty', 'Fashion'];

export const VideoFeedStage: React.FC = () => {
  const {
    state,
    filteredVideos,
    isSyncingFeed,
    syncFeed,
    setActiveCategory,
    setActiveVideo,
    setActiveTab,
  } = useComflu();
  const videos = filteredVideos;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const activeIndex = Math.max(
    0,
    videos.findIndex((v) => v.id === state.activeVideoId)
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || videos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
            const vidId = entry.target.getAttribute('data-video-id');
            if (vidId) setActiveVideo(vidId);
          }
        });
      },
      { root: container, threshold: 0.65 }
    );

    slideRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [videos, setActiveVideo]);

  const lastProgrammaticId = useRef<string>(state.activeVideoId);
  useEffect(() => {
    if (state.activeVideoId !== lastProgrammaticId.current) {
      lastProgrammaticId.current = state.activeVideoId;
      const el = slideRefs.current.get(state.activeVideoId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [state.activeVideoId]);

  const scrollToIndex = (index: number) => {
    const target = videos[index];
    if (!target) return;
    lastProgrammaticId.current = target.id;
    setActiveVideo(target.id);
    const el = slideRefs.current.get(target.id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
      if (e.key === 'ArrowDown' && activeIndex < videos.length - 1) {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp' && activeIndex > 0) {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeIndex,
    videos.length,
    state.activeTab,
    state.commentsVideoId,
    state.introModalOpen,
    state.aboutModalOpen,
    state.waitlistModal.open,
  ]);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#F8FAFC]">
      {/* Pure-White Category Filter Bar + Sync New Videos */}
      <div className="z-20 shrink-0 border-b border-slate-100 bg-white/95 px-3 py-2 backdrop-blur-md">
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
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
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
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-600 active:scale-95 disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 text-blue-600 ${isSyncingFeed ? 'animate-spin' : ''}`} />
            <span className="whitespace-nowrap">
              {isSyncingFeed ? 'Syncing...' : 'Sync New Videos'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Feed + Collapsible Side Price Analysis Layout */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Fluid Vertical Scroll-Snap Discovery Stage */}
        <div className="relative min-w-0 flex-1 overflow-hidden">
          {videos.length === 0 ? (
            <div className="flex h-full w-full items-center justify-center p-6">
              <div className="w-full max-w-sm rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h2 className="mt-3 font-display text-base font-bold text-slate-950">
                  No {state.activeCategory} videos yet
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Sync the latest creator reviews or publish a {state.activeCategory} video directly
                  from Creator Studio.
                </p>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('All')}
                    className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    View All Videos
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('post')}
                    className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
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
              className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll scroll-smooth overscroll-y-contain"
            >
              {videos.map((video) => (
                <div
                  key={video.id}
                  data-video-id={video.id}
                  ref={(node) => {
                    if (node) slideRefs.current.set(video.id, node);
                    else slideRefs.current.delete(video.id);
                  }}
                  className="h-full w-full snap-start snap-always"
                >
                  <VideoSlide video={video} isActive={video.id === state.activeVideoId} />
                </div>
              ))}
            </div>
          )}

          {/* Floating Desktop/Tablet Vertical Navigation Controls */}
          {videos.length > 1 && (
            <div
              className={`absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-2 ${
                state.detailsSheetOpen ? 'xl:flex' : 'md:flex'
              }`}
            >
              <button
                type="button"
                onClick={() => scrollToIndex(Math.max(0, activeIndex - 1))}
                disabled={activeIndex <= 0}
                aria-label="Previous video"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-700 shadow-sm backdrop-blur-md transition-all duration-200 hover:border-slate-300 hover:text-slate-950 active:scale-95 disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronUp className="h-4 w-4" />
              </button>

              <div className="flex flex-col items-center gap-1 py-1">
                {videos.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => scrollToIndex(idx)}
                    aria-label={`Video ${idx + 1}`}
                    className={`rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? 'h-4 w-1.5 bg-slate-950'
                        : 'h-1.5 w-1.5 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollToIndex(Math.min(videos.length - 1, activeIndex + 1))}
                disabled={activeIndex >= videos.length - 1}
                aria-label="Next video"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-700 shadow-sm backdrop-blur-md transition-all duration-200 hover:border-slate-300 hover:text-slate-950 active:scale-95 disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Collapsible Side Price Analysis Panel (md:+) & Mobile Slide-Up Drawer */}
        <ProductBottomSheet />
      </div>
    </div>
  );
};
