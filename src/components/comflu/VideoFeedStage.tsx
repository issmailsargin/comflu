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
  }, [videos]);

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
      if (state.activeTab !== 'reels' || state.detailsSheetOpen || state.commentsVideoId) {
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
  }, [activeIndex, videos.length, state.activeTab, state.detailsSheetOpen, state.commentsVideoId]);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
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

      {/* Subtle Desktop Vertical Controls */}
      <div className="hidden md:flex flex-col items-center gap-2 absolute right-5 top-1/2 -translate-y-1/2 z-20">
        <button
          type="button"
          onClick={() => scrollToIndex(Math.max(0, activeIndex - 1))}
          disabled={activeIndex <= 0}
          aria-label="Previous reel"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-zinc-900/80 text-zinc-200 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronUp className="h-4 w-4" />
        </button>

        <span className="font-mono text-[11px] tabular-nums text-zinc-500">
          {activeIndex + 1}/{videos.length}
        </span>

        <button
          type="button"
          onClick={() => scrollToIndex(Math.min(videos.length - 1, activeIndex + 1))}
          disabled={activeIndex >= videos.length - 1}
          aria-label="Next reel"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-zinc-900/80 text-zinc-200 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
