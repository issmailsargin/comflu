import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ScanLine,
  Share2,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { TaggedProduct, VideoPost } from '../../types/commerce';
import { useComflu } from '../../store/ComfluContext';
import { formatUSD, getBestOffer, getTotalPrice } from '../../utils/pricing';
import { ReelPlayer } from './ReelPlayer';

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
    launchFrameScan,
    launchQueryScan,
    pushToast,
  } = useComflu();

  const mp4VideoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isCapturingFrame, setIsCapturingFrame] = useState(false);

  const isVisibleActive = isActive && state.activeTab === 'reels';

  const highlightedProduct: TaggedProduct | undefined =
    (isActive
      ? video.taggedProducts.find((p) => p.id === state.selectedProductId)
      : undefined) ?? video.taggedProducts[0];

  const bestOffer = highlightedProduct ? getBestOffer(highlightedProduct.offers) : null;
  const lowestPrice = bestOffer ? getTotalPrice(bestOffer) : 49;
  const avgMarketPrice =
    highlightedProduct && highlightedProduct.offers.length > 0
      ? Math.max(
          lowestPrice + 4,
          Math.round(
            highlightedProduct.offers.reduce((sum, offer) => sum + getTotalPrice(offer), 0) /
              highlightedProduct.offers.length
          )
        )
      : Math.round(lowestPrice * 1.12);

  const storeCount = highlightedProduct?.offers.length ?? 4;
  const trustScore = Math.min(99, Math.max(94, highlightedProduct?.trustRating ?? 96));
  const alreadyInBag = highlightedProduct ? isInBag(highlightedProduct.id) : false;
  const isPricePanelOpen = isActive && state.detailsSheetOpen;

  useEffect(() => {
    if (isVisibleActive && video.taggedProducts[0]) {
      selectProduct(video.taggedProducts[0].id);
    }
  }, [isVisibleActive, video.id]);

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleOpenComparePrices = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (highlightedProduct) {
      selectProduct(highlightedProduct.id);
    }
    setDetailsSheetOpen(true);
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

  const handleScanFrame = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCapturingFrame) return;
    setIsCapturingFrame(true);

    try {
      const productQuery = highlightedProduct?.name || video.title;
      const el = mp4VideoRef.current;

      // Only run canvas capture when active media is a ready HTMLVideoElement (never YouTube iframe)
      if (!video.youtubeId && el && el.readyState >= 2 && el.videoWidth > 0 && el.videoHeight > 0) {
        try {
          const vw = el.videoWidth;
          const vh = el.videoHeight;
          const maxDim = 800;
          const longest = Math.max(vw, vh);
          const scale = longest > maxDim ? maxDim / longest : 1;

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
            const capturedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
            launchFrameScan(capturedDataUrl, productQuery, video.id, highlightedProduct);
            return;
          }
        } catch {
          // SecurityError / InvalidStateError on iPadOS Safari -> seamless fallback below
        }
      }

      launchQueryScan(
        productQuery,
        video.posterUrl,
        video.id,
        highlightedProduct,
        video.caption
      );
    } finally {
      setIsCapturingFrame(false);
    }
  };

  const channelLabel = video.channelName || video.creatorName;

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 items-center justify-center overflow-hidden px-2 pb-[96px] pt-[108px] sm:px-4">
      <div className="mx-auto flex h-full w-full max-w-[440px] shrink-0 items-end justify-center gap-2 sm:gap-3">
        {/* Clean Masked Vertical Video Frame (fixed column on tablet/desktop, full-height portrait on mobile) */}
        <div className="relative h-full min-w-0 flex-1 overflow-hidden rounded-[22px] border border-slate-200/85 bg-slate-950 shadow-[0_14px_38px_rgba(15,23,42,0.1)] md:aspect-[9/16] md:flex-none md:w-auto md:max-w-[calc(440px-56px)]">
          <ReelPlayer
            youtubeId={video.youtubeId}
            mp4Url={video.videoUrl}
            isActive={isVisibleActive}
            title={video.title}
            channelName={channelLabel}
            onPlayingChange={setIsPlaying}
            mp4ElementRef={mp4VideoRef}
          />

          {/* Subtle Bottom Scrim for Contrast Above Moving Video */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-56 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />

          {/* Bottom-Left Always-Visible Creator Attribution + Floating Product & Best Price Card (z-30) */}
          <div
            onClick={stopBubble}
            onPointerDown={stopBubble}
            onMouseDown={stopBubble}
            onTouchStart={stopBubble}
            className="pointer-events-auto absolute inset-x-3 bottom-3 z-30 space-y-2"
          >
            {/* Compact Creator & Video Title Line */}
            <div className="px-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white drop-shadow-xs">
                <span className="truncate">{channelLabel}</span>
                {video.creatorVerified && (
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-blue-400" />
                )}
                <span className="text-white/50" aria-hidden="true">
                  ·
                </span>
                <span className="shrink-0 text-[10px] font-medium text-white/85">
                  {video.category}
                </span>
                {!isPlaying && isVisibleActive && (
                  <>
                    <span className="text-white/50" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[10px] font-medium text-white/80">Paused</span>
                  </>
                )}
              </div>
              <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-white/90 drop-shadow-xs">
                {video.title}
              </p>
            </div>

            {/* Always-Visible Floating Product & Best Price Card (no backdrop-blur over video) */}
            {highlightedProduct && (
              <div className="rounded-2xl border border-white/90 bg-white/96 p-2.5 text-slate-950 shadow-[0_12px_32px_rgba(15,23,42,0.22)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      {highlightedProduct.brand}
                    </p>
                    <h3 className="line-clamp-1 font-display text-xs font-bold leading-snug text-slate-950">
                      {highlightedProduct.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    onTouchStart={stopBubble}
                    onPointerDown={stopBubble}
                    aria-label={alreadyInBag ? 'Saved in Bag' : 'Save product to Bag'}
                    title={alreadyInBag ? 'Saved in Bag' : 'Save to Bag'}
                    className={`relative z-30 flex h-8 w-8 shrink-0 touch-manipulation items-center justify-center rounded-xl border transition-all active:scale-95 ${
                      alreadyInBag
                        ? 'border-emerald-200 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {alreadyInBag ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <ShoppingBag className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {/* Lowest Price vs Crossed-Out Avg + Trust Score + Store Count */}
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-base font-extrabold tabular-nums text-emerald-700">
                      {formatUSD(lowestPrice)}
                    </span>
                    <span className="font-mono text-[11px] font-medium tabular-nums text-slate-400 line-through">
                      {formatUSD(avgMarketPrice)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 font-mono tabular-nums text-emerald-700">
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      <span>{trustScore}% Trust</span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="whitespace-nowrap text-slate-600">
                      {storeCount} stores
                    </span>
                  </div>
                </div>

                {/* Prominent Compare Prices CTA */}
                <button
                  type="button"
                  onClick={handleOpenComparePrices}
                  onTouchStart={stopBubble}
                  onPointerDown={stopBubble}
                  className="relative z-30 mt-2 flex h-9 w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-600 active:scale-[0.99]"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Compare Prices</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Compact Right-Side Vertical Action Rail (z-30, touch-manipulation) */}
        <div
          onClick={stopBubble}
          onTouchStart={stopBubble}
          onPointerDown={stopBubble}
          className="relative z-30 flex w-[44px] shrink-0 flex-col items-center gap-3 pb-2"
        >
          <button
            type="button"
            onClick={handleScanFrame}
            onTouchStart={stopBubble}
            disabled={isCapturingFrame}
            aria-label="Scan / Find Product"
            title="Scan / Find Product"
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform active:scale-95 disabled:opacity-60"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-200/90 bg-blue-50/95 text-blue-600 shadow-xs transition-colors group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white">
              <ScanLine className={`h-[17px] w-[17px] ${isCapturingFrame ? 'animate-pulse' : ''}`} />
            </span>
            <span className="text-[10px] font-semibold leading-none text-blue-700">
              Scan
            </span>
          </button>

          <button
            type="button"
            onClick={handleTogglePriceAnalysis}
            onTouchStart={stopBubble}
            aria-label="Compare Prices"
            aria-pressed={isPricePanelOpen}
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform active:scale-95"
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xs transition-colors ${
                isPricePanelOpen
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200/90 bg-white/95 text-slate-800 group-hover:border-blue-300 group-hover:text-blue-600'
              }`}
            >
              <BarChart3 className="h-[17px] w-[17px]" />
            </span>
            <span
              className={`text-[10px] font-semibold leading-none ${
                isPricePanelOpen ? 'text-blue-600' : 'text-slate-600'
              }`}
            >
              Compare
            </span>
          </button>

          {highlightedProduct && bestOffer && (
            <button
              type="button"
              onClick={handleSave}
              onTouchStart={stopBubble}
              aria-label={alreadyInBag ? 'Saved in Bag' : 'Save to Bag'}
              className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform active:scale-95"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xs transition-colors ${
                  alreadyInBag
                    ? 'border-emerald-200 bg-emerald-600 text-white'
                    : 'border-slate-200/90 bg-white/95 text-slate-800 group-hover:border-slate-300 group-hover:text-slate-950'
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
            onTouchStart={stopBubble}
            aria-label="Share video link"
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform active:scale-95"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white/95 text-slate-800 shadow-xs transition-colors group-hover:border-slate-300 group-hover:text-slate-950">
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
