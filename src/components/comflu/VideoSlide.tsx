import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Share2,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TaggedProduct, VideoPost } from '../../types/commerce';
import { useComflu } from '../../store/ComfluContext';
import { formatUSD, getBestOffer, getTotalPrice } from '../../utils/pricing';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  extractYouTubeVideoId,
} from '../../utils/youtube';
import { MediaImage } from './MediaImage';

interface VideoSlideProps {
  video: VideoPost;
  isActive: boolean;
}

export const VideoSlide: React.FC<VideoSlideProps> = ({ video, isActive }) => {
  const {
    state,
    selectProduct,
    addProductToBag,
    isInBag,
    setDetailsSheetOpen,
    pushToast,
  } = useComflu();

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isMuted, setIsMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [embedFailed, setEmbedFailed] = useState(false);

  const validYouTubeId = video.youtubeVideoId
    ? extractYouTubeVideoId(video.youtubeVideoId)
    : null;

  const isVisibleActive = isActive && state.activeTab === 'reels';
  const shouldMountYouTube = Boolean(isVisibleActive && validYouTubeId && !embedFailed);
  const hasRealVideo = Boolean(video.videoUrl && !videoFailed);

  const highlightedProduct: TaggedProduct | undefined =
    (isActive
      ? video.taggedProducts.find((p) => p.id === state.selectedProductId)
      : undefined) ?? video.taggedProducts[0];

  const bestOffer = highlightedProduct ? getBestOffer(highlightedProduct.offers) : null;
  const alreadyInBag = highlightedProduct ? isInBag(highlightedProduct.id) : false;
  const isPricePanelOpen = isActive && state.detailsSheetOpen;

  useEffect(() => {
    if (!isVisibleActive) {
      setIsMuted(true);
      if (videoRef.current) videoRef.current.pause();
      return;
    }

    setEmbedFailed(false);
    if (video.taggedProducts[0]) {
      selectProduct(video.taggedProducts[0].id);
    }

    if (videoRef.current && hasRealVideo) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }, [isVisibleActive, hasRealVideo, video.id]);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func: nextMuted ? 'mute' : 'unMute',
            args: [],
          }),
          '*'
        );
        if (!nextMuted) {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({
              event: 'command',
              func: 'playVideo',
              args: [],
            }),
            '*'
          );
        }
      } catch {
        // Ignore postMessage errors if iframe is still initializing
      }
    }

    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const handleTogglePriceAnalysis = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (highlightedProduct) {
      selectProduct(highlightedProduct.id);
    }
    setDetailsSheetOpen(!isPricePanelOpen);
  };

  const handleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (highlightedProduct && bestOffer) {
      addProductToBag(highlightedProduct, bestOffer, video.id);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/?reel=${encodeURIComponent(video.id)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      pushToast('Link Copied', video.title, 'brand');
    } catch {
      pushToast('Link Ready', video.title, 'brand');
    }
  };

  const channelLabel = video.channelName || video.creatorName;

  return (
    <div className="flex h-full w-full items-center justify-center px-2 py-2 sm:px-4 sm:py-3">
      <div className="flex h-full max-h-[calc(100dvh-110px)] max-w-full items-end justify-center gap-2 sm:gap-3">
        {/* Clean, Unobstructed 9:16 Video Card */}
        <div className="relative aspect-[9/16] h-full max-w-[calc(100%-54px)] overflow-hidden rounded-[22px] border border-slate-200/85 bg-slate-100 shadow-[0_14px_38px_rgba(15,23,42,0.1)]">
          {shouldMountYouTube && validYouTubeId ? (
            <iframe
              ref={iframeRef}
              src={buildYouTubeEmbedUrl(validYouTubeId, {
                autoplay: true,
                mute: true,
                loop: true,
                enableJsApi: true,
              })}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onError={() => setEmbedFailed(true)}
              className="h-full w-full border-0 bg-slate-950"
            />
          ) : hasRealVideo ? (
            <video
              ref={videoRef}
              src={video.videoUrl}
              poster={video.posterUrl}
              playsInline
              loop
              autoPlay={isVisibleActive}
              muted={isMuted}
              onError={() => setVideoFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <MediaImage
              src={
                validYouTubeId
                  ? buildYouTubeThumbnailUrl(validYouTubeId)
                  : video.posterUrl
              }
              alt={video.title}
              className="h-full w-full object-cover"
            />
          )}

          {/* Top-Right Sleek 36x36 Floating Mute/Unmute Toggle */}
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-white/85 text-slate-900 shadow-sm backdrop-blur-md transition-all hover:bg-white active:scale-95"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4 text-blue-600" />
            )}
          </button>

          {/* Subtle Bottom Scrim + Compact Channel / Title / Product Pill */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent px-3.5 pb-3 pt-10">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
              <span className="truncate">{channelLabel}</span>
              {video.creatorVerified && (
                <CheckCircle2 className="h-3 w-3 shrink-0 text-blue-400" />
              )}
              <span className="text-white/45" aria-hidden="true">
                ·
              </span>
              <span className="shrink-0 text-[10px] font-medium text-white/80">
                {video.category}
              </span>
            </div>

            <p className="mt-0.5 line-clamp-1 text-xs font-medium text-white/90">
              {video.title}
            </p>

            {highlightedProduct && bestOffer && (
              <button
                type="button"
                onClick={handleTogglePriceAnalysis}
                className="pointer-events-auto mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-slate-950 shadow-sm backdrop-blur-md transition-colors hover:bg-white"
              >
                <span className="truncate">{highlightedProduct.name}</span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="shrink-0 font-mono font-bold tabular-nums text-emerald-700">
                  {formatUSD(getTotalPrice(bestOffer))}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Right-Side Vertical Action Rail (max 44px wide) */}
        <div className="flex w-[44px] shrink-0 flex-col items-center gap-3 pb-2">
          <button
            type="button"
            onClick={handleTogglePriceAnalysis}
            aria-label="Price Analysis"
            aria-pressed={isPricePanelOpen}
            className="group flex flex-col items-center gap-1 transition-transform active:scale-95"
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition-colors ${
                isPricePanelOpen
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200/90 bg-white/90 text-slate-800 group-hover:border-blue-300 group-hover:text-blue-600'
              }`}
            >
              <BarChart3 className="h-[17px] w-[17px]" />
            </span>
            <span
              className={`text-[10px] font-semibold leading-none ${
                isPricePanelOpen ? 'text-blue-600' : 'text-slate-600'
              }`}
            >
              Prices
            </span>
          </button>

          {highlightedProduct && bestOffer && (
            <button
              type="button"
              onClick={handleSave}
              aria-label={alreadyInBag ? 'Saved in Bag' : 'Save to Bag'}
              className="group flex flex-col items-center gap-1 transition-transform active:scale-95"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xs backdrop-blur-md transition-colors ${
                  alreadyInBag
                    ? 'border-emerald-200 bg-emerald-600 text-white'
                    : 'border-slate-200/90 bg-white/90 text-slate-800 group-hover:border-slate-300 group-hover:text-slate-950'
                }`}
              >
                <ShoppingBag className="h-[17px] w-[17px]" />
              </span>
              <span
                className={`text-[10px] font-semibold leading-none ${
                  alreadyInBag ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {alreadyInBag ? 'Saved' : 'Save'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share video link"
            className="group flex flex-col items-center gap-1 transition-transform active:scale-95"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-800 shadow-xs backdrop-blur-md transition-colors group-hover:border-slate-300 group-hover:text-slate-950">
              <Share2 className="h-[17px] w-[17px]" />
            </span>
            <span className="text-[10px] font-semibold leading-none text-slate-600">
              Share
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
