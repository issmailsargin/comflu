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
import { getBestOffer, getTotalPrice } from '../../utils/pricing';
import { formatRegionalPrice, getRegionalOffersForProduct } from '../../utils/regionPricing';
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

  const regionalData = highlightedProduct
    ? getRegionalOffersForProduct(highlightedProduct, state.region)
    : { offers: [], currency: (state.region === 'TR' ? 'TRY' : 'USD') as 'TRY' | 'USD' };

  const bestOffer = getBestOffer(regionalData.offers);
  const lowestPrice = bestOffer ? getTotalPrice(bestOffer) : state.region === 'TR' ? 1799 : 49;
  const avgMarketPrice =
    regionalData.offers.length > 0
      ? Math.max(
          lowestPrice + (state.region === 'TR' ? 120 : 4),
          Math.round(
            regionalData.offers.reduce((sum, offer) => sum + getTotalPrice(offer), 0) /
              regionalData.offers.length
          )
        )
      : Math.round(lowestPrice * 1.12);

  const storeCount = regionalData.offers.length || 4;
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
      pushToast('Bağlantı Kopyalandı', video.title, 'brand');
    } catch {
      pushToast('Bağlantı Hazır', video.title, 'brand');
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
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 items-center justify-center overflow-hidden px-2 pb-[88px] pt-[92px] md:py-0 md:px-0">
      <div className="mx-auto flex h-full w-full max-w-[496px] shrink-0 items-end justify-center gap-2.5 md:h-[94dvh] md:my-auto md:items-end md:gap-3">
        {/* Centered 9:16 Masked Vertical Video Frame */}
        <div className="relative h-full min-w-0 flex-1 overflow-hidden rounded-[24px] border border-white/[0.1] bg-[#0B0C10] shadow-[0_24px_64px_rgba(0,0,0,0.75)] md:h-[94dvh] md:w-full md:max-w-[440px] md:rounded-[28px]">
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
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-60 bg-gradient-to-t from-[#070709]/95 via-[#070709]/55 to-transparent" />

          {/* Bottom-Left Always-Visible Creator Attribution + Obsidian Floating Product & Best Price Card (z-30) */}
          <div
            onClick={stopBubble}
            onPointerDown={stopBubble}
            onMouseDown={stopBubble}
            onTouchStart={stopBubble}
            className="pointer-events-auto absolute inset-x-3 bottom-3 z-30 space-y-2"
          >
            {/* Compact Creator & Video Title Line */}
            <div className="px-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                <span className="truncate">{channelLabel}</span>
                {video.creatorVerified && (
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-[#3B82F6]" />
                )}
                <span className="text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="shrink-0 text-[10px] font-medium text-white/80">
                  {video.category}
                </span>
                {!isPlaying && isVisibleActive && (
                  <>
                    <span className="text-white/40" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[10px] font-medium text-[#9CA3AF]">Duraklatıldı</span>
                  </>
                )}
              </div>
              <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-white/85">
                {video.title}
              </p>
            </div>

            {/* Always-Visible Elevated Obsidian Product Card (no backdrop-filter over video for WebKit stability) */}
            {highlightedProduct && (
              <div className="animate-card-enter rounded-2xl border border-white/[0.12] bg-[#111216]/95 p-3 text-white shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#3B82F6]">
                      {highlightedProduct.brand}
                    </p>
                    <h3 className="line-clamp-1 font-display text-xs font-bold leading-snug text-white">
                      {highlightedProduct.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    onTouchStart={stopBubble}
                    onPointerDown={stopBubble}
                    aria-label={alreadyInBag ? 'Kaydedildi' : 'Ürünü Kaydet'}
                    title={alreadyInBag ? 'Kaydedildi' : 'Kaydet'}
                    className={`relative z-30 flex h-8 w-8 shrink-0 touch-manipulation items-center justify-center rounded-xl border transition-all ease-comflu active:scale-[0.96] ${
                      alreadyInBag
                        ? 'border-[#10B981]/50 bg-[#10B981] text-[#070709]'
                        : 'border-white/[0.12] bg-white/[0.06] text-white/85 hover:border-white/25 hover:bg-white/[0.12]'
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
                    <span className="font-mono text-base font-bold tabular-nums text-[#10B981]">
                      {formatRegionalPrice(lowestPrice, regionalData.currency)}
                    </span>
                    <span className="font-mono text-[11px] font-medium tabular-nums text-[#9CA3AF] line-through">
                      {formatRegionalPrice(avgMarketPrice, regionalData.currency)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-[#10B981]/15 px-1.5 py-0.5 font-mono tabular-nums text-[#10B981]">
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      <span>%{trustScore} Güven</span>
                    </span>
                    <span className="text-white/25" aria-hidden="true">
                      ·
                    </span>
                    <span className="whitespace-nowrap text-[#9CA3AF]">
                      {storeCount} mağaza
                    </span>
                  </div>
                </div>

                {/* Prominent Compare Prices CTA */}
                <button
                  type="button"
                  onClick={handleOpenComparePrices}
                  onTouchStart={stopBubble}
                  onPointerDown={stopBubble}
                  className="btn-sheen relative z-30 mt-2.5 flex h-9 w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-[#070709] transition-all duration-200 ease-comflu hover:bg-zinc-100 active:scale-[0.96]"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Fiyatları Karşılaştır</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Compact Right-Side Vertical Action Rail (Obsidian tactile pills) */}
        <div
          onClick={stopBubble}
          onTouchStart={stopBubble}
          onPointerDown={stopBubble}
          className="relative z-30 flex w-[46px] shrink-0 flex-col items-center gap-3 pb-2"
        >
          <button
            type="button"
            onClick={handleScanFrame}
            onTouchStart={stopBubble}
            disabled={isCapturingFrame}
            aria-label="Ürünü Tara"
            title="Ürünü Tara"
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96] disabled:opacity-60"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-500/40 bg-[#2563EB]/20 text-[#60A5FA] shadow-[0_0_20px_rgba(37,99,235,0.3)] transition-all duration-200 ease-comflu group-hover:border-[#3B82F6] group-hover:bg-[#2563EB] group-hover:text-white">
              <ScanLine className={`h-[17px] w-[17px] ${isCapturingFrame ? 'animate-pulse' : ''}`} />
            </span>
            <span className="text-[10px] font-semibold leading-none text-[#60A5FA]">
              Tara
            </span>
          </button>

          <button
            type="button"
            onClick={handleTogglePriceAnalysis}
            onTouchStart={stopBubble}
            aria-label="Fiyat Karşılaştır"
            aria-pressed={isPricePanelOpen}
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96]"
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md transition-all duration-200 ease-comflu ${
                isPricePanelOpen
                  ? 'border-[#3B82F6] bg-[#2563EB] text-white'
                  : 'border-white/[0.12] bg-[#111216]/90 text-white/90 group-hover:border-white/25 group-hover:text-white'
              }`}
            >
              <BarChart3 className="h-[17px] w-[17px]" />
            </span>
            <span
              className={`text-[10px] font-semibold leading-none ${
                isPricePanelOpen ? 'text-[#3B82F6]' : 'text-[#9CA3AF]'
              }`}
            >
              Fiyat
            </span>
          </button>

          {highlightedProduct && bestOffer && (
            <button
              type="button"
              onClick={handleSave}
              onTouchStart={stopBubble}
              aria-label={alreadyInBag ? 'Kaydedildi' : 'Kaydet'}
              className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96]"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md transition-all duration-200 ease-comflu ${
                  alreadyInBag
                    ? 'border-[#10B981]/50 bg-[#10B981] text-[#070709]'
                    : 'border-white/[0.12] bg-[#111216]/90 text-white/90 group-hover:border-white/25'
                }`}
              >
                <ShoppingBag className="h-[17px] w-[17px]" />
              </span>
              <span
                className={`text-[10px] font-semibold leading-none ${
                  alreadyInBag ? 'text-[#10B981]' : 'text-[#9CA3AF]'
                }`}
              >
                {alreadyInBag ? 'Kayıtlı' : 'Kaydet'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            onTouchStart={stopBubble}
            aria-label="Paylaş"
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-[#111216]/90 text-white/90 shadow-md transition-all duration-200 ease-comflu group-hover:border-white/25 group-hover:text-white">
              <Share2 className="h-[17px] w-[17px]" />
            </span>
            <span className="text-[10px] font-semibold leading-none text-[#9CA3AF]">
              Paylaş
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
