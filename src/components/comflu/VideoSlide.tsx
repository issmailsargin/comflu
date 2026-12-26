import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ScanLine,
  Share2,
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
  const alreadyInBag = highlightedProduct ? isInBag(highlightedProduct.id) : false;
  const isPricePanelOpen = isActive && state.detailsSheetOpen;

  useEffect(() => {
    if (isVisibleActive && video.taggedProducts[0]) {
      selectProduct(video.taggedProducts[0].id);
    }
  }, [isVisibleActive, video.id]);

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

      // For direct MP4 videos, capture live frame via offscreen canvas when CORS allows
      const el = mp4VideoRef.current;
      if (!video.youtubeId && el && el.videoWidth > 0 && el.videoHeight > 0) {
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
          try {
            ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
            const capturedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
            launchFrameScan(capturedDataUrl, productQuery, video.id);
            return;
          } catch {
            // Fall through to grounded product query scan
          }
        }
      }

      launchQueryScan(productQuery, video.posterUrl, video.id);
    } finally {
      setIsCapturingFrame(false);
    }
  };

  const channelLabel = video.channelName || video.creatorName;

  return (
    <div className="flex h-full w-full items-center justify-center px-2 py-2 sm:px-4 sm:py-3">
      <div className="flex h-full max-h-[calc(100dvh-110px)] max-w-full items-end justify-center gap-2 sm:gap-3">
        {/* Clean Masked 9:16 Video Frame */}
        <div className="relative aspect-[9/16] h-full max-w-[calc(100%-54px)] overflow-hidden rounded-[22px] border border-slate-200/85 bg-slate-950 shadow-[0_14px_38px_rgba(15,23,42,0.1)]">
          <ReelPlayer
            youtubeId={video.youtubeId}
            mp4Url={video.videoUrl}
            isActive={isVisibleActive}
            title={video.title}
            channelName={channelLabel}
            onPlayingChange={setIsPlaying}
            mp4ElementRef={mp4VideoRef}
          />

          {/* Subtle Bottom Scrim + Channel / Title / Product Tag (pointer-events-none except product CTA) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent px-3.5 pb-3 pt-12">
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
              {!isPlaying && isVisibleActive && (
                <>
                  <span className="text-white/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[10px] font-medium text-white/75">Paused</span>
                </>
              )}
            </div>

            <p className="mt-0.5 line-clamp-1 text-xs font-medium text-white/95">
              {video.title}
            </p>

            {highlightedProduct && bestOffer && (
              <button
                type="button"
                onClick={handleTogglePriceAnalysis}
                className="pointer-events-auto mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-950 shadow-sm backdrop-blur-md transition-colors hover:bg-white"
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

        {/* Compact Right-Side Vertical Action Rail */}
        <div className="flex w-[44px] shrink-0 flex-col items-center gap-3 pb-2">
          <button
            type="button"
            onClick={handleScanFrame}
            disabled={isCapturingFrame}
            aria-label="Scan / Find Product"
            title="Scan / Find Product"
            className="group flex flex-col items-center gap-1 transition-transform active:scale-95 disabled:opacity-60"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-200/90 bg-blue-50/95 text-blue-600 shadow-xs backdrop-blur-md transition-colors group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white">
              <ScanLine className={`h-[17px] w-[17px] ${isCapturingFrame ? 'animate-pulse' : ''}`} />
            </span>
            <span className="text-[10px] font-semibold leading-none text-blue-700">
              Scan
            </span>
          </button>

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
