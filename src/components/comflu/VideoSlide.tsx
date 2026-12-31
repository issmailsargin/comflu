import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronUp,
  ScanLine,
  Share2,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { TaggedProduct, VideoPost } from '../../types/commerce';
import { useComflu } from '../../store/ComfluContext';
import { useLocale } from '../../context/LocaleContext';
import {
  canonicalizeProductTitle,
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
  const { t } = useLocale();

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
  const alreadyInBag = highlightedProduct ? isInBag(highlightedProduct.id) : false;

  const cleanProductName = canonicalizeProductTitle(
    highlightedProduct?.name || video.title
  );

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
      pushToast(t('linkCopied'), cleanProductName, 'brand');
    } catch {
      pushToast(t('linkReady'), cleanProductName, 'brand');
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
                    <span>{t('arLocking')}</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Measured Compact Bottom Scrim (keeps >80% of 9:16 vertical video crystal clear) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-40 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

          {/* Compact 2-Line Instagram-Style Bottom Caption + Interactive Price Pill (z-30) */}
          <div
            onClick={stopBubble}
            onPointerDown={stopBubble}
            onMouseDown={stopBubble}
            className="pointer-events-auto absolute inset-x-3 bottom-3 z-30 space-y-2"
          >
            {/* Line 1: Creator/brand + concise 1-line Turkish description */}
            <div className="flex items-center gap-1.5 px-0.5 text-[11px] leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              <span className="inline-flex shrink-0 items-center gap-1 font-bold text-white">
                <span className="max-w-[118px] truncate">{channelLabel}</span>
                {video.creatorVerified && (
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-[#3B82F6]" />
                )}
              </span>
              <span className="text-white/45" aria-hidden="true">
                ·
              </span>
              <p className="min-w-0 flex-1 truncate font-medium text-white/85">
                {video.caption}
              </p>
            </div>

            {/* Line 2: Sleek compact translucent product & USD price pill */}
            {highlightedProduct && (
              <button
                type="button"
                onClick={handleOpenComparePrices}
                onPointerDown={stopBubble}
                aria-label={`${cleanProductName} fiyatlarını karşılaştır`}
                className="group relative z-30 flex min-h-[40px] w-full touch-manipulation items-center justify-between gap-2 rounded-full border border-white/20 bg-black/65 px-3.5 py-2 text-left text-white shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-all duration-200 ease-comflu hover:border-white/35 hover:bg-black/78 active:scale-[0.98]"
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[11.5px]">
                  <span className="truncate font-semibold text-white">
                    {cleanProductName}
                  </span>
                  <span className="shrink-0 text-white/40" aria-hidden="true">
                    ·
                  </span>
                  <AnimatedPrice
                    value={lowestPrice}
                    className="shrink-0 font-mono text-xs font-bold text-[#10B981]"
                  />
                </span>

                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-white/90 transition-colors group-hover:text-white">
                  <span>{t('seePrices')}</span>
                  <ChevronUp className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" />
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Sleek Right-Side Vertical Action Rail: Scan, Save, Share only */}
        <div
          onClick={stopBubble}
          onPointerDown={stopBubble}
          className="relative z-30 flex w-[46px] shrink-0 flex-col items-center gap-3.5 pb-2"
        >
          <button
            type="button"
            onClick={handleArScanReel}
            disabled={arScanning}
            aria-label={t('actionScan')}
            title={t('actionScan')}
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96] disabled:opacity-75"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2563EB]/35 bg-[#2563EB]/12 text-[#2563EB] shadow-[0_6px_18px_rgba(37,99,235,0.22)] transition-all duration-200 ease-comflu group-hover:border-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white dark:border-blue-500/40 dark:bg-[#2563EB]/20 dark:text-[#60A5FA] dark:shadow-[0_0_20px_rgba(37,99,235,0.3)]">
              <ScanLine className={`h-[17px] w-[17px] ${arScanning ? 'animate-pulse' : ''}`} />
            </span>
            <span className="text-[10px] font-semibold leading-none text-[#2563EB] dark:text-[#60A5FA]">
              {t('actionScan')}
            </span>
          </button>

          {highlightedProduct && bestOffer && (
            <button
              type="button"
              onClick={handleSave}
              aria-label={alreadyInBag ? t('actionSavedFull') : t('actionSave')}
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
                {alreadyInBag ? t('actionSaved') : t('actionSave')}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            aria-label={t('actionShare')}
            className="group relative z-30 flex touch-manipulation flex-col items-center gap-1 transition-transform ease-comflu active:scale-[0.96]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.09] bg-white/95 text-[#0B0B0F] shadow-md transition-all duration-200 ease-comflu group-hover:border-black/25 dark:border-white/[0.12] dark:bg-[#111216]/90 dark:text-white/90 dark:group-hover:border-white/25 dark:group-hover:text-white">
              <Share2 className="h-[17px] w-[17px]" />
            </span>
            <span className="text-[10px] font-semibold leading-none text-[#52525B] dark:text-[#9CA3AF]">
              {t('actionShare')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
