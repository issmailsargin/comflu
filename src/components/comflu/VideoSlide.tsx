import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  MessageCircle,
  ShoppingBag,
  Share2,
  Crosshair,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ExternalLink,
  CheckCircle2,
  ChevronRight,
  X,
  ShieldCheck,
  Tv,
} from 'lucide-react';
import { TaggedProduct, VideoPost } from '../../types/commerce';
import { useComflu } from '../../store/ComfluContext';
import {
  formatCompactCount,
  formatTime,
  formatUSD,
  getBestOffer,
  getTotalPrice,
} from '../../utils/pricing';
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
    setCurrentTime,
    selectProduct,
    scanAtPoint,
    scanActiveItem,
    clearScanLock,
    toggleLikeVideo,
    addProductToBag,
    recordStoreClick,
    isInBag,
    setCommentsVideoId,
    setDetailsSheetOpen,
    pushToast,
  } = useComflu();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const lastTimedProductRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [embedActive, setEmbedActive] = useState(false);
  const [embedFailed, setEmbedFailed] = useState(false);
  const [localTime, setLocalTime] = useState(0);
  const [duration, setDuration] = useState(video.duration || 24);

  const validYouTubeId = video.youtubeVideoId
    ? extractYouTubeVideoId(video.youtubeVideoId)
    : null;
  const canRenderYouTubeEmbed = Boolean(isActive && validYouTubeId && embedActive && !embedFailed);
  const hasRealVideo = Boolean(video.videoUrl && !videoFailed);
  const isLiked = state.likedVideoIds.includes(video.id);

  const activeScan =
    isActive && state.scanLock?.videoId === video.id ? state.scanLock : null;
  const isLocking = activeScan?.phase === 'locking';
  const isLocked = activeScan?.phase === 'locked';

  const timedProduct: TaggedProduct | undefined =
    video.taggedProducts.find((p) => localTime >= p.startTime && localTime < p.endTime) ??
    video.taggedProducts[0];

  const highlightedProduct: TaggedProduct | undefined =
    (isActive
      ? video.taggedProducts.find((p) => p.id === state.selectedProductId)
      : undefined) ?? timedProduct;

  const bestOffer = highlightedProduct ? getBestOffer(highlightedProduct.offers) : null;
  const alreadyInBag = highlightedProduct ? isInBag(highlightedProduct.id) : false;

  useEffect(() => {
    lastTimedProductRef.current = null;
    if (!isActive || state.activeTab !== 'reels') {
      setIsPlaying(false);
      setEmbedActive(false);
      if (videoRef.current) videoRef.current.pause();
      return;
    }

    setIsPlaying(true);
    setLocalTime(0);
    setCurrentTime(0);
    setEmbedFailed(false);
    if (video.taggedProducts[0]) {
      lastTimedProductRef.current = video.taggedProducts[0].id;
      selectProduct(video.taggedProducts[0].id);
    }

    if (videoRef.current && hasRealVideo) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }, [isActive, state.activeTab, hasRealVideo, video.id]);

  useEffect(() => {
    if (!isActive || !isPlaying || hasRealVideo || canRenderYouTubeEmbed || state.activeTab !== 'reels') {
      return;
    }
    const tickMs = 200;
    const interval = window.setInterval(() => {
      setLocalTime((prev) => {
        const next = prev + tickMs / 1000;
        return next >= duration ? 0 : next;
      });
    }, tickMs);
    return () => window.clearInterval(interval);
  }, [isActive, isPlaying, hasRealVideo, canRenderYouTubeEmbed, duration, state.activeTab]);

  useEffect(() => {
    if (!isActive) return;
    setCurrentTime(localTime);

    if (!activeScan && timedProduct && timedProduct.id !== lastTimedProductRef.current) {
      lastTimedProductRef.current = timedProduct.id;
      selectProduct(timedProduct.id);
    }
  }, [localTime, isActive, timedProduct?.id, activeScan]);

  const handleTogglePlay = () => {
    if (validYouTubeId && !embedFailed) {
      setEmbedActive((prev) => !prev);
      return;
    }
    const next = !isPlaying;
    setIsPlaying(next);
    if (videoRef.current && hasRealVideo) {
      if (next) {
        const p = videoRef.current.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        videoRef.current.pause();
      }
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
    pushToast(nextMuted ? 'Audio Muted' : 'Audio Unmuted', video.title, 'default');
  };

  const handleSeek = (targetSeconds: number) => {
    const clamped = Math.max(0, Math.min(duration, targetSeconds));
    setLocalTime(clamped);
    setCurrentTime(clamped);
    if (videoRef.current && hasRealVideo) {
      videoRef.current.currentTime = clamped;
    }
    const match = video.taggedProducts.find(
      (p) => clamped >= p.startTime && clamped < p.endTime
    );
    if (match) {
      lastTimedProductRef.current = match.id;
      selectProduct(match.id);
    }
  };

  const handleFrameTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (canRenderYouTubeEmbed) return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    const tapX = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const tapY = Math.max(10, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
    scanAtPoint(video.id, tapX, tapY, true);
  };

  const handleFindThisProduct = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLocked) {
      setDetailsSheetOpen(true);
    } else {
      scanActiveItem(video.id, localTime, true);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?reel=${encodeURIComponent(video.id)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      pushToast('Link Copied', video.title, 'brand');
    } catch {
      pushToast('Ready to Share', video.title, 'brand');
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (localTime / duration) * 100) : 0;
  const channelLabel = video.channelName || video.creatorName;

  return (
    <div className="relative flex h-full w-full items-center justify-center sm:py-3">
      {/* Pure-White Elevated 9:16 Discovery Card */}
      <div className="relative h-full w-full max-w-[432px] overflow-hidden bg-slate-100 sm:aspect-[9/16] sm:w-auto sm:rounded-[30px] sm:border sm:border-slate-200/90 sm:shadow-[0_24px_70px_rgba(15,23,42,0.12)]">
        {/* Media Canvas */}
        <div
          ref={frameRef}
          onClick={handleFrameTap}
          className="relative h-full w-full cursor-crosshair select-none overflow-hidden bg-slate-100"
        >
          {canRenderYouTubeEmbed && validYouTubeId ? (
            <iframe
              src={buildYouTubeEmbedUrl(validYouTubeId, { autoplay: true })}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onError={() => {
                setEmbedFailed(true);
                setEmbedActive(false);
              }}
              className="h-full w-full border-0 bg-slate-950"
            />
          ) : hasRealVideo ? (
            <video
              ref={videoRef}
              src={video.videoUrl}
              poster={video.posterUrl}
              playsInline
              loop
              muted={isMuted}
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (dur && Number.isFinite(dur) && dur > 1) setDuration(dur);
              }}
              onTimeUpdate={(e) => setLocalTime(e.currentTarget.currentTime)}
              onError={() => setVideoFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="relative h-full w-full overflow-hidden">
              <MediaImage
                src={
                  validYouTubeId
                    ? buildYouTubeThumbnailUrl(validYouTubeId)
                    : video.posterUrl
                }
                alt={video.title}
                className={`h-full w-full object-cover transition-transform duration-[5200ms] ease-out ${
                  isActive && isPlaying && !isLocking ? 'scale-[1.05]' : 'scale-100'
                }`}
              />
              {/* Crisp Centered Play Overlay */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (validYouTubeId && !embedFailed) {
                    setEmbedActive(true);
                  } else {
                    handleTogglePlay();
                  }
                }}
                aria-label={validYouTubeId ? 'Play video' : 'Toggle video preview'}
                className="group absolute left-1/2 top-[41%] z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 transition-transform hover:scale-105 active:scale-95"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/90 bg-white/95 text-slate-950 shadow-[0_14px_38px_rgba(15,23,42,0.28)] backdrop-blur-md transition-colors group-hover:bg-blue-600 group-hover:text-white">
                  <Play className="h-6 w-6 translate-x-0.5 fill-current" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/80 bg-white/92 px-3 py-1 text-[11px] font-semibold text-slate-900 shadow-md backdrop-blur-md">
                  <Tv className="h-3 w-3 text-blue-600" />
                  <span>{validYouTubeId ? 'Play Video' : 'Video Preview'}</span>
                </span>
              </button>
            </div>
          )}

          {/* Editorial Contrast Gradients */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/55 via-slate-950/15 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-slate-950/78 via-slate-950/34 to-transparent" />

          {/* Optical Hotspots (hidden during active YouTube iframe playback) */}
          {!canRenderYouTubeEmbed &&
            !isLocking &&
            video.taggedProducts.map((item) => {
              const cx = item.hotspot.x + item.hotspot.width / 2;
              const cy = item.hotspot.y + item.hotspot.height / 2;
              if (isLocked && activeScan?.productId === item.id) return null;
              const isHighlighted = highlightedProduct?.id === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  title={`Compare ${item.brand} prices`}
                  aria-label={`Inspect ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    scanAtPoint(video.id, cx, cy, true);
                  }}
                  style={{ left: `${cx}%`, top: `${cy}%` }}
                  className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 p-3"
                >
                  <span className="relative flex h-5 w-5 items-center justify-center">
                    {isHighlighted && (
                      <span className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-blue-500/90" />
                    )}
                    <span
                      className={`absolute inset-0 rounded-full border-2 backdrop-blur-sm transition-transform duration-200 group-hover:scale-125 ${
                        isHighlighted
                          ? 'border-white bg-blue-600/90 shadow-[0_4px_16px_rgba(37,99,235,0.55)]'
                          : 'border-white/90 bg-slate-900/45 group-hover:bg-blue-600/85'
                      }`}
                    />
                    <span className="relative h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                </button>
              );
            })}

          {/* Precision Optical Aperture Lock Reticle */}
          {activeScan && !canRenderYouTubeEmbed && (
            <div className="pointer-events-none absolute inset-0 z-20">
              <div
                className={`absolute inset-0 transition-opacity duration-300 ${
                  isLocking ? 'bg-slate-950/20 opacity-100' : 'opacity-0'
                }`}
              />

              <div
                key={`${activeScan.productId}-${activeScan.phase}`}
                style={{
                  left: `${isLocking ? activeScan.tapX : activeScan.lockX}%`,
                  top: `${isLocking ? activeScan.tapY : activeScan.lockY}%`,
                }}
                className="absolute transition-all duration-500 ease-out"
              >
                <span className="animate-aperture-ripple pointer-events-none absolute left-0 top-0 h-20 w-20 rounded-full border-2 border-blue-500/80" />

                <div className="animate-aperture-contract relative flex h-24 w-24 items-center justify-center">
                  <svg
                    viewBox="0 0 100 100"
                    className={`h-full w-full drop-shadow-[0_2px_10px_rgba(15,23,42,0.35)] ${
                      isLocking ? 'animate-reticle-orbit' : ''
                    }`}
                    fill="none"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      stroke={isLocked ? '#2563EB' : '#FFFFFF'}
                      strokeWidth="1.8"
                      strokeDasharray={isLocking ? '14 8' : '22 10'}
                    />
                    <circle cx="50" cy="50" r="26" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
                    <line x1="50" y1="3" x2="50" y2="13" stroke="#2563EB" strokeWidth="2.2" />
                    <line x1="50" y1="87" x2="50" y2="97" stroke="#2563EB" strokeWidth="2.2" />
                    <line x1="3" y1="50" x2="13" y2="50" stroke="#2563EB" strokeWidth="2.2" />
                    <line x1="87" y1="50" x2="97" y2="50" stroke="#2563EB" strokeWidth="2.2" />
                  </svg>
                  <span
                    className={`absolute h-2.5 w-2.5 rounded-full border border-white ${
                      isLocked
                        ? 'bg-blue-600 shadow-[0_0_14px_rgba(37,99,235,0.95)]'
                        : 'bg-white'
                    }`}
                  />
                </div>

                {/* Floating Lock Tag */}
                <div
                  className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 ${
                    activeScan.lockY > 68 ? '-top-12' : 'top-14'
                  }`}
                >
                  {isLocking ? (
                    <div className="flex items-center gap-2 whitespace-nowrap rounded-2xl border border-slate-200 bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-slate-900 shadow-xl backdrop-blur-md">
                      <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                      <span>Matching product...</span>
                    </div>
                  ) : highlightedProduct && bestOffer ? (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailsSheetOpen(true);
                      }}
                      className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl border border-blue-200 bg-white/95 py-1.5 pl-3 pr-2 text-[11px] shadow-xl backdrop-blur-md transition-transform hover:scale-[1.03]"
                    >
                      <span className="font-semibold text-slate-900">{highlightedProduct.brand}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-mono font-bold tabular-nums text-emerald-600">
                        {formatUSD(getTotalPrice(bestOffer))}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearScanLock();
                        }}
                        aria-label="Clear scan lock"
                        className="ml-0.5 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Floating Top Bar: Channel Attribution + Find This Product */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3.5">
          <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-2xl border border-white/80 bg-white/94 py-1.5 pl-2 pr-3 shadow-md backdrop-blur-md">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-slate-950 font-display text-[11px] font-bold text-white">
              {channelLabel.trim().charAt(0).toUpperCase() || 'C'}
            </span>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1 text-xs font-bold text-slate-900">
                <span className="truncate">{channelLabel}</span>
                {video.creatorVerified && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                )}
                <span className="ml-0.5 shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-600">
                  {video.category}
                </span>
              </div>
              <div className="truncate text-[10px] font-medium text-slate-500">
                {formatCompactCount(video.viewsCount)} views
                {video.trustScoreLabel ? ` · ${video.trustScoreLabel} Trust` : ''}
                {video.isAffiliateSponsored ? ' · Affiliate / Sponsored' : ''}
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            {canRenderYouTubeEmbed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEmbedActive(false);
                }}
                className="flex h-10 shrink-0 items-center rounded-2xl border border-white/85 bg-white/95 px-2.5 text-[11px] font-semibold text-slate-800 shadow-md backdrop-blur-md transition-colors hover:bg-white"
              >
                Thumbnail
              </button>
            )}
            <button
              type="button"
              onClick={handleFindThisProduct}
              disabled={isLocking}
              className={`flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border px-3 text-xs font-semibold shadow-md backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                isLocked
                  ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                  : 'border-white/85 bg-white/95 text-slate-900 hover:border-blue-200 hover:text-blue-700'
              }`}
            >
              <Crosshair
                className={`h-3.5 w-3.5 ${isLocked ? 'text-white' : 'text-blue-600'} ${
                  isLocking ? 'animate-spin' : ''
                }`}
              />
              <span>
                {isLocking ? 'Finding...' : 'Find This Product'}
              </span>
            </button>
          </div>
        </div>

        {/* Right Edge Quick Actions & Audio Mute/Unmute Rail */}
        <div className="absolute bottom-56 right-3 z-30 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleLikeVideo(video.id);
            }}
            aria-label="Like video"
            className="flex flex-col items-center gap-0.5 transition-transform duration-150 hover:scale-105 active:scale-90"
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition-colors ${
                isLiked
                  ? 'border-rose-200 bg-rose-500 text-white'
                  : 'border-white/85 bg-white/92 text-slate-800 hover:bg-white'
              }`}
            >
              <Heart className={`h-[17px] w-[17px] ${isLiked ? 'fill-white' : ''}`} />
            </span>
            <span className="font-mono text-[10px] font-semibold tabular-nums text-white drop-shadow-[0_1px_4px_rgba(15,23,42,0.8)]">
              {formatCompactCount(video.likesCount)}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCommentsVideoId(video.id);
            }}
            aria-label="Open comments"
            className="flex flex-col items-center gap-0.5 transition-transform duration-150 hover:scale-105 active:scale-90"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/85 bg-white/92 text-slate-800 shadow-md backdrop-blur-md transition-colors hover:bg-white">
              <MessageCircle className="h-[17px] w-[17px]" />
            </span>
            <span className="font-mono text-[10px] font-semibold tabular-nums text-white drop-shadow-[0_1px_4px_rgba(15,23,42,0.8)]">
              {video.comments.length}
            </span>
          </button>

          {highlightedProduct && bestOffer && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                addProductToBag(highlightedProduct, bestOffer, video.id);
              }}
              aria-label="Save to bag"
              className="flex flex-col items-center gap-0.5 transition-transform duration-150 hover:scale-105 active:scale-90"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition-colors ${
                  alreadyInBag
                    ? 'border-emerald-200 bg-emerald-600 text-white'
                    : 'border-white/85 bg-white/92 text-slate-800 hover:bg-white'
                }`}
              >
                <ShoppingBag className="h-[17px] w-[17px]" />
              </span>
              <span className="text-[10px] font-semibold text-white drop-shadow-[0_1px_4px_rgba(15,23,42,0.8)]">
                {alreadyInBag ? 'Saved' : 'Save'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleShare();
            }}
            aria-label="Share video"
            className="flex flex-col items-center gap-0.5 transition-transform duration-150 hover:scale-105 active:scale-90"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/85 bg-white/92 text-slate-800 shadow-md backdrop-blur-md transition-colors hover:bg-white">
              <Share2 className="h-[17px] w-[17px]" />
            </span>
          </button>

          {/* Mute / Unmute Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleMute();
            }}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="flex flex-col items-center gap-0.5 transition-transform duration-150 hover:scale-105 active:scale-90"
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition-colors ${
                !isMuted
                  ? 'border-slate-900 bg-slate-950 text-white'
                  : 'border-white/85 bg-white/92 text-slate-800 hover:bg-white'
              }`}
            >
              {isMuted ? (
                <VolumeX className="h-[17px] w-[17px]" />
              ) : (
                <Volume2 className="h-[17px] w-[17px]" />
              )}
            </span>
            <span className="text-[10px] font-semibold text-white drop-shadow-[0_1px_4px_rgba(15,23,42,0.8)]">
              {isMuted ? 'Muted' : 'Sound'}
            </span>
          </button>
        </div>

        {/* Bottom Single-Product Floating Card + Caption + Timeline */}
        <div className="absolute inset-x-0 bottom-0 z-30 flex flex-col gap-2.5 p-3.5">
          {highlightedProduct && bestOffer && (
            <div
              key={highlightedProduct.id}
              className="animate-card-enter flex items-center gap-3 rounded-[20px] border border-white bg-white/96 p-2.5 shadow-[0_16px_42px_rgba(15,23,42,0.24)] backdrop-blur-xl transition-transform duration-200 hover:-translate-y-0.5"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectProduct(highlightedProduct.id);
                  setDetailsSheetOpen(true);
                }}
                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100"
              >
                <MediaImage
                  src={highlightedProduct.imageUrl}
                  alt={highlightedProduct.name}
                  focalPoint={highlightedProduct.focalPoint}
                  scale={1.35}
                  className="h-full w-full object-cover"
                />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectProduct(highlightedProduct.id);
                  setDetailsSheetOpen(true);
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    <ShieldCheck className="h-3 w-3 shrink-0" />
                    {video.matchType === 'Similar Match' ? 'Similar Match' : 'Best Price'}
                  </span>
                  <span className="truncate text-[10px] font-semibold text-slate-500">
                    {bestOffer.store}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-slate-950">
                  {highlightedProduct.name}
                </p>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                  <span className="font-mono font-bold tabular-nums text-emerald-700">
                    {formatUSD(getTotalPrice(bestOffer))}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-blue-600">
                    <span>Tagged Product</span>
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
              </button>

              <a
                href={bestOffer.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  recordStoreClick(video.id);
                }}
                className="flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-slate-950 px-3.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-blue-600 active:scale-95"
              >
                <span>Go to Store</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Video Caption */}
          <div className="pr-12 drop-shadow-[0_1px_6px_rgba(15,23,42,0.75)]">
            <h2 className="truncate font-display text-sm font-semibold text-white">
              {video.title}
            </h2>
            <p className="line-clamp-1 text-[11px] text-white/85">{video.caption}</p>
          </div>

          {/* Playback & Timeline Scrubber */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePlay();
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/92 text-slate-900 shadow-sm transition-transform active:scale-95"
            >
              {isPlaying ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3 translate-x-px" />
              )}
            </button>

            <div
              role="slider"
              aria-label="Video timeline"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(localTime)}
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                handleSeek(ratio * duration);
              }}
              className="relative flex h-4 flex-1 cursor-pointer items-center"
            >
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              {video.taggedProducts.map((p) => {
                const pct = duration > 0 ? (p.startTime / duration) * 100 : 0;
                const activeDot = highlightedProduct?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    title={`${p.brand} (${formatTime(p.startTime)})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSeek(p.startTime + 0.1);
                      const cx = p.hotspot.x + p.hotspot.width / 2;
                      const cy = p.hotspot.y + p.hotspot.height / 2;
                      scanAtPoint(video.id, cx, cy, false);
                    }}
                    style={{ left: `${pct}%` }}
                    className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-transform hover:scale-125 ${
                      activeDot ? 'scale-110 bg-blue-600' : 'bg-slate-400'
                    }`}
                  />
                );
              })}
            </div>

            <span className="font-mono text-[10px] font-semibold tabular-nums text-white/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.8)]">
              {formatTime(localTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
