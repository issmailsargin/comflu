import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ScanLine,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { TaggedProduct, VideoPost } from '../../types/commerce';
import { useComflu } from '../../store/ComfluContext';
import {
  canonicalizeProductTitle,
  formatUSD,
  getBestOffer,
  getTotalPrice,
} from '../../utils/pricing';
import { getRegionalOffersForProduct } from '../../utils/regionPricing';
import { ReelPlayer } from './ReelPlayer';
import { AnimatedPrice } from './AnimatedPrice';

interface VideoSlideProps {
  video: VideoPost;
  isActive: boolean;
  shouldMountMedia: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onUnavailable?: (youtubeId: string) => void;
}

const CATEGORY_LABELS_TR: Record<string, string> = {
  Tech: 'Teknoloji',
  Beauty: 'Güzellik',
  Fashion: 'Moda',
  Gadgets: 'Ev & Yaşam',
};

export const VideoSlide: React.FC<VideoSlideProps> = ({
  video,
  isActive,
  shouldMountMedia,
  isMuted,
  onToggleMute,
  onUnavailable,
}) => {
  const {
    state,
    selectProduct,
    addProductToBag,
    isInBag,
    setDetailsSheetOpen,
    pushToast,
  } = useComflu();

  const mp4VideoRef = useRef<HTMLVideoElement | null>(null);
  const arScanTimerRef = useRef<number | null>(null);
  const [arScanning, setArScanning] = useState(false);

  const isVisibleActive = isActive && state.activeTab === 'reels';

  const highlightedProduct: TaggedProduct | undefined =
    (isActive
      ? video.taggedProducts.find((p) => p.id === state.selectedProductId)
      : undefined) ?? video.taggedProducts[0];

  const regionalData = highlightedProduct
    ? getRegionalOffersForProduct(highlightedProduct, 'GLOBAL')
    : { offers: [], currency: 'USD' as const };

  const bestOffer = getBestOffer(regionalData.offers);
  const lowestPrice = bestOffer ? getTotalPrice(bestOffer) : 89;
  const avgMarketPrice =
    regionalData.offers.length > 0
      ? Math.max(
          lowestPrice + 6,
          Math.round(
            regionalData.offers.reduce((sum, offer) => sum + getTotalPrice(offer), 0) /
              regionalData.offers.length
          )
        )
      : Math.round(lowestPrice * 1.12);

  const storeCount = regionalData.offers.length || 4;
  const trustScore = Math.min(99, Math.max(94, highlightedProduct?.trustRating ?? 96));
  const alreadyInBag = highlightedProduct ? isInBag(highlightedProduct.id) : false;

  const cleanProductName = canonicalizeProductTitle(
    highlightedProduct?.name || video.title
  );
  const categoryLabel = CATEGORY_LABELS_TR[video.category] || video.category;

  useEffect(() => {
    if (isVisibleActive && video.taggedProducts[0]) {
      selectProduct(video.taggedProducts[0].id);
    }
  }, [isVisibleActive, video.id]);

  useEffect(() => {
    return () => {
      if (arScanTimerRef.current) {
        window.clearTimeout(arScanTimerRef.current);
      }
    };
  }, []);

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
      pushToast('Bağlantı Kopyalandı', cleanProductName, 'brand');
    } catch {
      pushToast('Bağlantı Hazır', cleanProductName, 'brand');
    }
  };

  /**
   * AR Scan Effect: triggers an Electric Sapphire horizontal laser sweep +
   * animated corner lock-on brackets pulsing cleanly over the video frame,
   * then springs open the live USD Price Analysis sheet.
   */
  const handleArScanReel = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (arScanning) return;

    if (highlightedProduct) {
      selectProduct(highlightedProduct.id);
    }

    setArScanning(true);
    if (arScanTimerRef.current) {
      window.clearTimeout(arScanTimerRef.current);
    }

    arScanTimerRef.current = window.setTimeout(() => {
      setArScanning(false);
      setDetailsSheetOpen(true);
    }, 460);
  };

  const channelLabel = video.channelName || video.creatorName;

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full shrink-0 items-center justify-center overflow-hidden px-2 pb-[88px] pt-[92px] md:py-0 md:px-0">
      <div className="mx-auto flex h-full w-full max-w-[496px] shrink-0 items-end justify-center gap-2.5 md:my-auto md:h-[94dvh] md:items-end md:gap-3">
        {/* Centered 9:16 Masked Vertical Video Frame — stays cleanly dark-framed in both Light & Dark modes */}
        <div className="relative h-full min-w-0 flex-1 overflow-hidden rounded-[24px] border border-black/[0.1] bg-black shadow-[0_22px_54px_rgba(15,23,42,0.18)] transition-shadow duration-250 dark:border-white/[0.1] dark:shadow-[0_24px_64px_rgba(0,0,0,0.75)] md:h-[94dvh] md:w-full md:max-w-[440px] md:rounded-[28px]">
          <ReelPlayer
            youtubeId={video.youtubeId}
            mp4Url={video.videoUrl}
            posterUrl={video.posterUrl}
            isActive={isVisibleActive}
            shouldMountMedia={shouldMountMedia && state.activeTab === 'reels'}
            isMuted={isMuted}
            onToggleMute={onToggleMute}
            title={cleanProductName}
            channelName={channelLabel}
            onUnavailable={onUnavailable}
            mp4ElementRef={mp4VideoRef}
          />

          {/* Electric Sapphire AR Scan Laser Sweep + Corner Lock-On Brackets */}
          {arScanning && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
            >
              <div className="absolute inset-0 bg-[#2563EB]/12" />
              <div className="animate-ar-laser absolute inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-[#3B82F6] to-transparent shadow-[0_0_24px_4px_rgba(59,130,246,0.95)]" />

              <div className="animate-ar-bracket absolute inset-x-10 top-1/4 bottom-1/3">
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-[3px] border-t-[3px] border-[#3B82F6] shadow-[0_0_16px_rgba(59,130,246,0.9)]" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-[3px] border-t-[3px] border-[#3B82F6] shadow-[0_0_16px_rgba(59,130,246,0.9)]" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-[3px] border-l-[3px] border-[#3B82F6] shadow-[0_0_16px_rgba(59,130,246,0.9)]" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-[3px] border-r-[3px] border-[#3B82F6] shadow-[0_0_16px_rgba(59,130,246,0.9)]" />

                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/50 bg-[#070709]/85 px-3 py-1 text-[11px] font-semibold text-blue-200 shadow-[0_0_24px_rgba(37,99,235,0.6)]">
                    <Sparkles className="h-3.5 w-3.5 text-[#3B82F6]" />
                    <span>Ürün Kilitleniyor...</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Subtle Bottom Scrim for Contrast Above Moving Video */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-60 bg-gradient-to-t from-[#070709]/95 via-[#070709]/55 to-transparent" />

          {/* Bottom-Left Always-Visible Creator Attribution + Floating Product & Best Price Card (z-30) */}
          <div
            onClick={stopBubble}
            onPointerDown={stopBubble}
            onMouseDown={stopBubble}
            className="pointer-events-auto absolute inset-x-3 bottom-3 z-30 space-y-2"
          >
            {/* Compact Creator & Category Line */}
            <div className="px-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                <span className="truncate">{channelLabel}</span>
                {video.creatorVerified && (
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-[#3B82F6]" />
                )}
                <span className="text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="shrink-0 text-[10px] font-medium text-white/85">
                  {categoryLabel}
                </span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-white/80">
                {video.caption}
              </p>
            </div>

            {/* Always-Visible Product Card (no backdrop-filter over video for iPadOS WebKit stability) */}
            {highlightedProduct && (
              <div className="animate-card-enter rounded-2xl border border-white/[0.12] bg-[#111216]/95 p-3 text-white shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#3B82F6]">
                        {highlightedProduct.brand}
                      </p>
                      <span className="text-white/25" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[10px] font-medium text-emerald-400">
                        Stokta · Tam Eşleşme
                      </span>
                    </div>
                    <h3 className="line-clamp-1 font-display text-xs font-bold leading-snug text-white">
                      {cleanProductName}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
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

                {/* Lowest USD Price vs Crossed-Out Avg + Trust Score + Store Count */}
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-baseline gap-1.5">
                    <AnimatedPrice
                      value={lowestPrice}
                      className="font-mono text-base font-bold text-[#10B981]"
                    />
                    <span className="font-mono text-[11px] font-medium tabular-nums text-[#9CA3AF] line-through">
                      {formatUSD(avgMarketPrice)}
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

        {/* Sleek Right-Side Vertical Action Rail: Tara, Kaydet, Paylaş only */}
        <div
          onClick={stopBubble}
          onPointerDown={stopBubble}
          className="relative z-30 flex w-[46px] shrink-0 flex-col items-center gap-3.5 pb-2"
        >
          <button
            type="button"
            onClick={handleArScanReel}
            disabled={arScanning}
            aria-label="Ürünü Tara"
            title="Ürünü Tara"
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96] disabled:opacity-75"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2563EB]/35 bg-[#2563EB]/12 text-[#2563EB] shadow-[0_6px_18px_rgba(37,99,235,0.22)] transition-all duration-200 ease-comflu group-hover:border-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white dark:border-blue-500/40 dark:bg-[#2563EB]/20 dark:text-[#60A5FA] dark:shadow-[0_0_20px_rgba(37,99,235,0.3)]">
              <ScanLine className={`h-[17px] w-[17px] ${arScanning ? 'animate-pulse' : ''}`} />
            </span>
            <span className="text-[10px] font-semibold leading-none text-[#2563EB] dark:text-[#60A5FA]">
              Tara
            </span>
          </button>

          {highlightedProduct && bestOffer && (
            <button
              type="button"
              onClick={handleSave}
              aria-label={alreadyInBag ? 'Kaydedildi' : 'Kaydet'}
              className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96]"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md transition-all duration-200 ease-comflu ${
                  alreadyInBag
                    ? 'border-[#059669]/50 bg-[#059669] text-white dark:border-[#10B981]/50 dark:bg-[#10B981] dark:text-[#070709]'
                    : 'border-black/[0.09] bg-white/95 text-[#0B0B0F] group-hover:border-black/25 dark:border-white/[0.12] dark:bg-[#111216]/90 dark:text-white/90 dark:group-hover:border-white/25'
                }`}
              >
                <ShoppingBag className="h-[17px] w-[17px]" />
              </span>
              <span
                className={`text-[10px] font-semibold leading-none ${
                  alreadyInBag
                    ? 'text-[#059669] dark:text-[#10B981]'
                    : 'text-[#52525B] dark:text-[#9CA3AF]'
                }`}
              >
                {alreadyInBag ? 'Kayıtlı' : 'Kaydet'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            aria-label="Paylaş"
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.09] bg-white/95 text-[#0B0B0F] shadow-md transition-all duration-200 ease-comflu group-hover:border-black/25 dark:border-white/[0.12] dark:bg-[#111216]/90 dark:text-white/90 dark:group-hover:border-white/25 dark:group-hover:text-white">
              <Share2 className="h-[17px] w-[17px]" />
            </span>
            <span className="text-[10px] font-semibold leading-none text-[#52525B] dark:text-[#9CA3AF]">
              Paylaş
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
