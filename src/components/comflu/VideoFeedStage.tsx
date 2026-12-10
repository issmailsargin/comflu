import React, { useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { VideoSlide } from './VideoSlide';

export const VideoFeedStage: React.FC = () => {
  const { state, setActiveVideo } = useComflu();
  const videos = state.videos;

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
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const vidId = entry.target.getAttribute('data-video-id');
            if (vidId) setActiveVideo(vidId);
          }
        });
      },
      { root: container, threshold: 0.6 }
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
        state.detailsSheetOpen ||
        state.commentsVideoId ||
        state.activeCreatorHandle ||
        state.introModalOpen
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
    state.detailsSheetOpen,
    state.commentsVideoId,
    state.activeCreatorHandle,
    state.introModalOpen,
  ]);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#F8FAFC]">
      {/* Pure Uninterrupted Vertical Snap-Scrolling Reels Stage (Zero Category Clutter) */}
      <div
        ref={containerRef}
        className="h-full w-full snap-y snap-mandatory overflow-y-scroll no-scrollbar"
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

      {/* Crisp Pure-White Floating Desktop Vertical Controls */}
      {videos.length > 1 && (
        <div className="hidden md:flex flex-col items-center gap-2.5 absolute right-6 top-1/2 -translate-y-1/2 z-20">
          <button
            type="button"
            onClick={() => scrollToIndex(Math.max(0, activeIndex - 1))}
            disabled={activeIndex <= 0}
            aria-label="Önceki video"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-700 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-950 active:scale-95 disabled:pointer-events-none disabled:opacity-30"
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
                    ? 'h-5 w-1.5 bg-slate-900'
                    : 'h-1.5 w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollToIndex(Math.min(videos.length - 1, activeIndex + 1))}
            disabled={activeIndex >= videos.length - 1}
            aria-label="Sonraki video"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-700 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-md transition-all duration-200 hover:translate-y-0.5 hover:border-slate-300 hover:text-slate-950 active:scale-95 disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
