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
  ChevronUp,
  X,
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
    isInBag,
    setCommentsVideoId,
    setDetailsSheetOpen,
    pushToast,
  } = useComflu();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [localTime, setLocalTime] = useState(0);
  const [duration, setDuration] = useState(video.duration || 24);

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
    if (!isActive || state.activeTab !== 'reels') {
      setIsPlaying(false);
      if (videoRef.current) videoRef.current.pause();
      return;
    }

    setIsPlaying(true);
    setLocalTime(0);
    setCurrentTime(0);
    if (videoRef.current && hasRealVideo) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }, [isActive, state.activeTab, hasRealVideo, video.id]);

  useEffect(() => {
    if (!isActive || !isPlaying || hasRealVideo || state.activeTab !== 'reels') return;
    const tickMs = 200;
    const interval = window.setInterval(() => {
      setLocalTime((prev) => {
        const next = prev + tickMs / 1000;
        return next >= duration ? 0 : next;
      });
    }, tickMs);
    return () => window.clearInterval(interval);
  }, [isActive, isPlaying, hasRealVideo, duration, state.activeTab]);

  const lastTimedProductRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isActive) return;
    setCurrentTime(localTime);

    if (!activeScan && timedProduct && timedProduct.id !== lastTimedProductRef.current) {
      lastTimedProductRef.current = timedProduct.id;
      selectProduct(timedProduct.id);
    }
  }, [localTime, isActive, timedProduct?.id, activeScan]);

  const handleTogglePlay = () => {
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
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    const tapX = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const tapY = Math.max(10, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
    scanAtPoint(video.id, tapX, tapY, true);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?reel=${encodeURIComponent(video.id)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      pushToast('Link copied', video.title);
    } catch {
      pushToast('Ready to share', video.title);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (localTime / duration) * 100) : 0;

  return (
    <div className="relative flex h-full w-full items-center justify-center sm:py-3">
      {/* Full-bleed on Mobile / Sleek 9:16 Phone Viewport on Desktop */}
      <div className="relative h-full w-full max-w-[440px] sm:aspect-[9/16] sm:w-auto sm:rounded-3xl sm:border sm:border-white/[0.1] overflow-hidden bg-zinc-950 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Tappable Media Canvas */}
        <div
          ref={frameRef}
          onClick={handleFrameTap}
          className="relative h-full w-full cursor-crosshair select-none overflow-hidden bg-black"
        >
          {hasRealVideo ? (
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
            <div className="h-full w-full overflow-hidden">
              <MediaImage
                src={video.posterUrl}
                alt={video.title}
                className={`h-full w-full object-cover transition-transform duration-[4500ms] ease-out ${
                  isActive && isPlaying && !isLocking ? 'scale-[1.045]' : 'scale-100'
                }`}
              />
            </div>
          )}

          {/* Editorial Edge Vignettes */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/30 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/95 via-black/65 to-transparent" />

          {/* Subtle Optical Anchor Dots on Objects */}
          {!isLocking &&
            video.taggedProducts.map((item) => {
              const cx = item.hotspot.x + item.hotspot.width / 2;
              const cy = item.hotspot.y + item.hotspot.height / 2;
              if (isLocked && activeScan?.productId === item.id) return null;

              return (
                <button
                  key={item.id}
                  type="button"
                  title={`Identify ${item.brand}`}
                  aria-label={`Identify ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    scanAtPoint(video.id, cx, cy, true);
                  }}
                  style={{ left: `${cx}%`, top: `${cy}%` }}
                  className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 p-3"
                >
                  <span className="relative flex h-4 w-4 items-center justify-center">
                    <span className="absolute inset-0 rounded-full border border-white/60 bg-black/35 backdrop-blur-sm transition-transform duration-300 group-hover:scale-150 group-hover:border-cyan-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)] transition-colors group-hover:bg-cyan-300" />
                  </span>
                </button>
              );
            })}

          {/* Custom Comflu Optical Aperture Visual-Lock Reticle */}
          {activeScan && (
            <div className="pointer-events-none absolute inset-0 z-20">
              <div
                className={`absolute inset-0 transition-opacity duration-300 ${
                  isLocking ? 'bg-black/25 opacity-100' : 'opacity-0'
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
                <span className="animate-aperture-ripple pointer-events-none absolute left-0 top-0 h-20 w-20 rounded-full border border-cyan-400/70" />

                <div className="animate-aperture-contract relative flex h-24 w-24 items-center justify-center">
                  <svg
                    viewBox="0 0 100 100"
                    className={`h-full w-full ${isLocking ? 'animate-reticle-orbit' : ''}`}
                    fill="none"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      stroke={isLocked ? 'rgba(34,211,238,0.9)' : 'rgba(255,255,255,0.85)'}
                      strokeWidth="1"
                      strokeDasharray={isLocking ? '14 8' : '22 10'}
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="26"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="0.75"
                    />
                    <line x1="50" y1="3" x2="50" y2="12" stroke="#22D3EE" strokeWidth="1.5" />
                    <line x1="50" y1="88" x2="50" y2="97" stroke="#22D3EE" strokeWidth="1.5" />
                    <line x1="3" y1="50" x2="12" y2="50" stroke="#22D3EE" strokeWidth="1.5" />
                    <line x1="88" y1="50" x2="97" y2="50" stroke="#22D3EE" strokeWidth="1.5" />
                  </svg>
                  <span
                    className={`absolute h-2 w-2 rounded-full ${
                      isLocked
                        ? 'bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,1)]'
                        : 'bg-white'
                    }`}
                  />
                </div>

                <div
                  className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 ${
                    activeScan.lockY > 68 ? '-top-12' : 'top-14'
                  }`}
                >
                  {isLocking ? (
                    <div className="flex items-center gap-2 whitespace-nowrap rounded-2xl border border-white/15 bg-zinc-950/90 px-3 py-1.5 text-[11px] font-medium text-zinc-100 shadow-2xl backdrop-blur-md">
                      <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
                      <span>Locking item...</span>
                    </div>
                  ) : highlightedProduct && bestOffer ? (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setDetailsSheetOpen(true);
                      }}
                      className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl border border-cyan-400/45 bg-zinc-950/92 pl-3 pr-2 py-1.5 text-[11px] shadow-2xl backdrop-blur-md"
                    >
                      <span className="font-medium text-zinc-100">{highlightedProduct.brand}</span>
                      <span className="text-zinc-600" aria-hidden="true">·</span>
                      <span className="font-mono font-semibold tabular-nums text-amber-300">
                        {formatUSD(getTotalPrice(bestOffer))}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearScanLock();
                        }}
                        aria-label="Clear lock"
                        className="ml-0.5 rounded-full p-0.5 text-zinc-500 hover:bg-white/10 hover:text-zinc-200"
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

        {/* Minimal Floating Top Chrome: Brand + Creator + Scan Trigger */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-4">
          <div className="pointer-events-auto flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-400/35 bg-zinc-950/75 font-display text-xs font-bold text-cyan-300 backdrop-blur-md">
              C
            </span>
            <div className="leading-tight drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
              <div className="flex items-center gap-1 text-xs font-semibold text-zinc-50">
                <span>{video.creatorName}</span>
                {video.creatorVerified && <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />}
              </div>
              <div className="text-[11px] text-zinc-300/85">
                {video.creatorHandle} · {formatCompactCount(video.viewsCount)} views
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              scanActiveItem(video.id, true);
            }}
            disabled={isLocking}
            className={`pointer-events-auto flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-2xl border px-3.5 text-xs font-semibold backdrop-blur-md transition-all active:scale-95 ${
              isLocked
                ? 'border-cyan-400/55 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
                : 'border-white/[0.16] bg-zinc-950/75 text-zinc-100 hover:border-cyan-400/50 hover:text-cyan-200'
            }`}
          >
            <Crosshair className={`h-3.5 w-3.5 text-cyan-400 ${isLocking ? 'animate-spin' : ''}`} />
            <span>{isLocking ? 'Scanning...' : isLocked ? 'Next Item' : 'Scan Item'}</span>
          </button>
        </div>

        {/* Right Edge Minimal Social & Bag Rail */}
        <div className="absolute bottom-48 right-3 z-30 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleLikeVideo(video.id);
            }}
            aria-label="Like reel"
            className="flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
                isLiked
                  ? 'border-amber-400/45 bg-amber-500/20 text-amber-300'
                  : 'border-white/[0.14] bg-zinc-950/65 text-zinc-100 hover:bg-zinc-900'
              }`}
            >
              <Heart className={`h-[18px] w-[18px] ${isLiked ? 'fill-amber-400' : ''}`} />
            </span>
            <span className="font-mono text-[10px] tabular-nums text-zinc-200">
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
            className="flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-zinc-950/65 text-zinc-100 backdrop-blur-md transition-colors hover:bg-zinc-900">
              <MessageCircle className="h-[18px] w-[18px]" />
            </span>
            <span className="font-mono text-[10px] tabular-nums text-zinc-200">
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
              aria-label="Add to bag"
              className="flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
                  alreadyInBag
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-300'
                    : 'border-white/[0.14] bg-zinc-950/65 text-zinc-100 hover:bg-zinc-900'
                }`}
              >
                <ShoppingBag className="h-[18px] w-[18px]" />
              </span>
              <span className="text-[10px] text-zinc-200">
                {alreadyInBag ? 'In Bag' : 'Bag'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleShare();
            }}
            aria-label="Share reel"
            className="flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-zinc-950/65 text-zinc-100 backdrop-blur-md transition-colors hover:bg-zinc-900">
              <Share2 className="h-[18px] w-[18px]" />
            </span>
          </button>

          {hasRealVideo && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMuted((prev) => !prev);
              }}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-zinc-950/65 text-zinc-100 backdrop-blur-md"
            >
              {isMuted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
            </button>
          )}
        </div>

        {/* Bottom Overlay: One-Tap Direct Store Link Bar + Caption + Scrubber */}
        <div className="absolute inset-x-0 bottom-0 z-30 flex flex-col gap-2.5 p-4">
          {!activeScan && (
            <div className="pointer-events-none flex items-center gap-1.5 text-[11px] font-medium text-zinc-300/90">
              <Crosshair className="h-3 w-3 text-cyan-400" />
              <span>Tap any product in frame for cheapest stores &amp; dupes</span>
            </div>
          )}

          {/* One-Tap Direct Store Link Card */}
          {highlightedProduct && bestOffer && (
            <div className="flex items-center gap-3 rounded-2xl border border-white/[0.14] bg-zinc-950/86 p-2.5 backdrop-blur-xl shadow-2xl">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectProduct(highlightedProduct.id);
                  setDetailsSheetOpen(true);
                }}
                className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-900"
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
                <div className="flex items-center gap-1.5 text-[10px] font-medium">
                  <span className="text-amber-300">Lowest · {bestOffer.store}</span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-cyan-300">
                    <span>Deals</span>
                    <ChevronUp className="h-3 w-3" />
                  </span>
                </div>
                <p className="truncate text-xs font-semibold text-zinc-50">
                  {highlightedProduct.name}
                </p>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="font-mono font-bold tabular-nums text-zinc-50">
                    {formatUSD(getTotalPrice(bestOffer))}
                  </span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="truncate text-zinc-400">
                    {highlightedProduct.alternatives.length > 0
                      ? `From ${formatUSD(highlightedProduct.alternatives[0].price)} alt`
                      : bestOffer.deliveryEstimate}
                  </span>
                </div>
              </button>

              {/* ONE-TAP REAL EXTERNAL STORE LINK */}
              <a
                href={bestOffer.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-cyan-400 px-3.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-300 active:scale-95"
              >
                <span>Shop</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Video Caption */}
          <div className="pr-12">
            <h2 className="truncate font-display text-sm font-semibold text-zinc-50">
              {video.title}
            </h2>
            <p className="line-clamp-1 text-[11px] text-zinc-400">{video.caption}</p>
          </div>

          {/* Playback & Timeline Bar */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePlay();
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-white/[0.1] bg-zinc-950/70 text-zinc-200 hover:text-white"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 translate-x-px" />}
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
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-[width] duration-150"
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
                    className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform hover:scale-125 ${
                      activeDot
                        ? 'border-zinc-950 bg-amber-400 scale-110'
                        : 'border-zinc-950 bg-zinc-200'
                    }`}
                  />
                );
              })}
            </div>

            <span className="font-mono text-[10px] tabular-nums text-zinc-400">
              {formatTime(localTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
