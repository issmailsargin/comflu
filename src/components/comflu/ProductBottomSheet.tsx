import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ExternalLink,
  ShieldCheck,
  ShoppingBag,
  TrendingDown,
  Truck,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useCurrency, useLocale } from '../../context/LocaleContext';
import {
  localizeCategory,
  localizeDeliveryEstimate,
  localizeStockStatus,
} from '../../i18n/translations';
import { StoreOffer } from '../../types/commerce';
import {
  canonicalizeProductTitle,
  getBestOffer,
  getStockStatus,
  getTotalPrice,
  sortOffers,
} from '../../utils/pricing';
import {
  getRegionalOffersForProduct,
  getRegionalPriceHistory,
} from '../../utils/regionPricing';
import { PriceHistorySparkline } from './PriceHistorySparkline';
import { AnimatedPrice } from './AnimatedPrice';

export const ProductBottomSheet: React.FC = () => {
  const {
    state,
    filteredVideos,
    activeVideo,
    selectedProduct,
    setDetailsSheetOpen,
    addProductToBag,
    addCustomItemToBag,
    recordStoreClick,
    isInBag,
  } = useComflu();
  const { language, isRTL, t } = useLocale();
  const { formatPrice } = useCurrency();

  const [sectionTab, setSectionTab] = useState<'exact' | 'similar'>('exact');

  useEffect(() => {
    if (!state.detailsSheetOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetailsSheetOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.detailsSheetOpen, setDetailsSheetOpen]);

  const currentReel = activeVideo ?? filteredVideos[0] ?? state.videos[0] ?? null;
  const currentProduct =
    selectedProduct ??
    currentReel?.taggedProducts[0] ??
    state.videos[0]?.taggedProducts[0] ??
    null;

  if (typeof document === 'undefined') return null;

  const isOpen = Boolean(state.detailsSheetOpen && currentReel && currentProduct);
  const cleanName = currentProduct ? canonicalizeProductTitle(currentProduct.name) : '';
  const { offers: regionalOffers } = currentProduct
    ? getRegionalOffersForProduct(currentProduct, 'GLOBAL')
    : { offers: [] as StoreOffer[] };
  const regionalHistory = currentProduct
    ? getRegionalPriceHistory(currentProduct, 'GLOBAL', regionalOffers)
    : [];

  const bestOffer = getBestOffer(regionalOffers);
  const sortedOffers = sortOffers(regionalOffers, 'lowest-price', false);

  const lowestTotal = bestOffer ? getTotalPrice(bestOffer) : 0;
  const avgMarketPrice =
    regionalOffers.length > 0
      ? Math.max(
          lowestTotal + 6,
          Math.round(
            regionalOffers.reduce((sum, offer) => sum + getTotalPrice(offer), 0) /
              regionalOffers.length
          )
        )
      : Math.round(lowestTotal * 1.12);

  const savingsAmount = Math.max(0, avgMarketPrice - lowestTotal);
  const bestInBag = Boolean(
    bestOffer &&
      currentProduct &&
      state.bag.some((b) => b.productId === currentProduct.id && b.store === bestOffer.store)
  );
  const trustScore = Math.min(99, Math.max(94, currentProduct?.trustRating || 96));
  const categoryLabel = currentProduct
    ? localizeCategory(language, currentProduct.category)
    : '';

  return createPortal(
    <AnimatePresence>
      {isOpen && currentReel && currentProduct && (
        <motion.div
          key="comflu-price-bottom-sheet"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${cleanName} Fiyat Analizi`}
          className="fixed inset-0 z-[9999] flex items-end justify-center"
        >
          {/* Translucent Backdrop — no backdrop-filter over active video/iframe for iPadOS Safari */}
          <div
            onClick={() => setDetailsSheetOpen(false)}
            className="fixed inset-0 bg-black/60"
          />

          {/* Spring-Animated Slide-Up Bottom Sheet (drag handle + tap outside or close button to dismiss) */}
          <motion.div
            dir={isRTL ? 'rtl' : 'ltr'}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 360, mass: 0.85 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) {
                setDetailsSheetOpen(false);
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-black/[0.08] bg-white pb-[env(safe-area-inset-bottom)] text-[#0B0B0F] shadow-[0_-20px_70px_rgba(15,23,42,0.22)] transition-colors duration-250 dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_-24px_80px_rgba(0,0,0,0.82)]"
          >
            {/* Swipe Grab Handle */}
            <div className="flex shrink-0 justify-center pt-2.5 pb-1">
              <span
                aria-hidden="true"
                className="h-1.5 w-10 rounded-full bg-black/15 dark:bg-white/20"
              />
            </div>

            {/* Product Header */}
            <div className="flex items-start justify-between gap-3 border-b border-black/[0.07] px-5 pt-2 pb-4 dark:border-white/[0.08]">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  <span className="text-[#2563EB] dark:text-[#3B82F6]">{currentProduct.brand}</span>
                  <span className="text-black/20 dark:text-white/25" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#52525B] dark:text-[#9CA3AF]">{categoryLabel}</span>
                  <span className="text-black/20 dark:text-white/25" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#059669] dark:text-[#10B981]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{t('verifiedRetailPrices')}</span>
                  </span>
                </div>

                <h2 className="mt-1 line-clamp-2 font-display text-base font-bold leading-snug text-[#0B0B0F] dark:text-white">
                  {cleanName}
                </h2>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <AnimatedPrice
                value={lowestTotal}
                className="font-mono text-xl font-bold text-[#059669] dark:text-[#10B981]"
              />
              <span className="font-mono text-xs font-medium tabular-nums text-[#71717A] line-through dark:text-[#9CA3AF]">
                {formatPrice(avgMarketPrice)}
              </span>
              {savingsAmount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#059669]/12 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                  <TrendingDown className="h-3 w-3" />
                  <span>{t('advantage', { amount: formatPrice(savingsAmount) })}</span>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDetailsSheetOpen(false)}
            aria-label={t('closeLabel')}
            className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.04] text-[#52525B] transition-all ease-comflu hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-[#9CA3AF] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pt-4 pb-8">
          {/* Tabs: Compare Stores / Similar Alternatives */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-black/[0.06] bg-[#F5F5F7] p-1 dark:border-white/[0.06] dark:bg-[#070709]">
            <button
              type="button"
              onClick={() => setSectionTab('exact')}
              className={`h-8 rounded-lg text-xs font-semibold transition-all ease-comflu ${
                sectionTab === 'exact'
                  ? 'bg-white text-[#0B0B0F] shadow-xs dark:bg-[#1D202A] dark:text-white'
                  : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              {t('compareStores', { count: sortedOffers.length })}
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('similar')}
              className={`h-8 touch-manipulation rounded-lg text-xs font-semibold transition-all ease-comflu ${
                sectionTab === 'similar'
                  ? 'bg-white text-[#2563EB] shadow-xs dark:bg-[#1D202A] dark:text-[#60A5FA]'
                  : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              {t('alternativesTab', { count: currentProduct.alternatives.length })}
            </button>
          </div>

          {/* Store-by-Store Comparison List */}
          {sectionTab === 'exact' && (
            <div className="space-y-2.5">
              {sortedOffers.map((offer, idx) => {
                const total = getTotalPrice(offer);
                const stockStatus = getStockStatus(offer);
                const stockLabel = localizeStockStatus(language, stockStatus);
                const isBest = idx === 0 || (bestOffer?.id === offer.id && offer.inStock);
                const saved = state.bag.some(
                  (b) => b.productId === currentProduct.id && b.store === offer.store
                );
                const staggerClass =
                  idx === 0
                    ? 'stagger-1'
                    : idx === 1
                    ? 'stagger-2'
                    : idx === 2
                    ? 'stagger-3'
                    : idx === 3
                    ? 'stagger-4'
                    : 'stagger-5';

                return (
                  <div
                    key={offer.id}
                    className={`animate-card-enter ${staggerClass} rounded-2xl border p-3.5 transition-all duration-200 ease-comflu ${
                      isBest
                        ? 'border-[#059669]/35 bg-[#059669]/[0.07] dark:border-[#10B981]/40 dark:bg-[#10B981]/[0.08]'
                        : 'border-black/[0.08] bg-[#F8F9FB] hover:border-black/15 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-[#0B0B0F] dark:text-white">
                            {offer.store}
                          </span>
                          {isBest && (
                            <span className="rounded-md bg-[#059669] px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-[#10B981] dark:text-[#070709]">
                              {t('bestPrice')}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#059669] dark:text-[#10B981]">
                            <ShieldCheck className="h-3 w-3" />
                            <span>{t('verified')}</span>
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                          <span
                            className={`font-medium ${
                              stockStatus === 'Out of Stock'
                                ? 'text-[#71717A]'
                                : stockStatus === 'Low Stock'
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'text-[#059669] dark:text-[#10B981]'
                            }`}
                          >
                            {stockLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3 w-3 text-[#71717A] dark:text-[#9CA3AF]" />
                            <span>
                              {localizeDeliveryEstimate(
                                language,
                                offer.deliveryEstimate,
                                offer.deliveryDays
                              )}
                            </span>
                          </span>
                        </div>
                      </div>

                      <AnimatedPrice
                        value={total}
                        className="shrink-0 font-mono text-base font-bold tabular-nums text-[#0B0B0F] dark:text-white"
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => addProductToBag(currentProduct, offer, currentReel.id)}
                        aria-label={saved ? t('actionSavedFull') : t('actionSave')}
                        className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-all ease-comflu active:scale-[0.96] ${
                          saved
                            ? 'border-[#059669]/40 bg-[#059669]/12 text-[#059669] dark:border-[#10B981]/45 dark:bg-[#10B981]/15 dark:text-[#10B981]'
                            : 'border-black/[0.09] bg-white text-[#0B0B0F] hover:bg-black/[0.04] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/85 dark:hover:bg-white/[0.09]'
                        }`}
                      >
                        {saved ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        )}
                        <span>{saved ? t('actionSavedFull') : t('actionSave')}</span>
                      </button>

                      <a
                        href={offer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordStoreClick(currentReel.id)}
                        className={`btn-sheen inline-flex h-8 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all ease-comflu active:scale-[0.96] ${
                          isBest
                            ? 'bg-[#0B0B0F] text-white hover:bg-[#2563EB] dark:bg-white dark:text-[#070709] dark:hover:bg-zinc-100'
                            : 'border border-black/[0.09] bg-white text-[#0B0B0F] hover:bg-black/[0.04] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/[0.1]'
                        }`}
                      >
                        <span>{t('goToStore')}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Budget Alternatives Tab */}
          {sectionTab === 'similar' && (
            <div className="space-y-2.5">
              {currentProduct.alternatives.map((alt, idx) => {
                const saved = isInBag(alt.id);
                const delivery = localizeDeliveryEstimate(language, alt.deliveryEstimate);
                const altPrice = alt.price + (alt.shippingCost ?? 0);

                return (
                  <div
                    key={alt.id}
                    className={`animate-card-enter ${
                      idx === 0 ? 'stagger-1' : 'stagger-2'
                    } rounded-2xl border border-black/[0.08] bg-[#F8F9FB] p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="line-clamp-1 text-xs font-bold text-[#0B0B0F] dark:text-white">
                          {alt.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                          {alt.store} · {t('verified')} · {delivery}
                        </p>
                      </div>
                      <AnimatedPrice
                        value={altPrice}
                        className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#0B0B0F] dark:text-white"
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          addCustomItemToBag({
                            productId: alt.id,
                            productName: alt.name,
                            brand: alt.brand,
                            imageUrl: currentProduct.imageUrl,
                            focalPoint: currentProduct.focalPoint,
                            store: alt.store,
                            price: altPrice,
                            currency: 'USD',
                            shippingCost: 0,
                            deliveryEstimate: delivery,
                            stockStatus: 'In Stock',
                            sellerTrustScore: alt.sellerTrustScore ?? 94,
                            url: alt.url,
                          })
                        }
                        className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-all ease-comflu active:scale-[0.96] ${
                          saved
                            ? 'border-[#059669]/40 bg-[#059669]/12 text-[#059669] dark:border-[#10B981]/45 dark:bg-[#10B981]/15 dark:text-[#10B981]'
                            : 'border-black/[0.09] bg-white text-[#0B0B0F] hover:bg-black/[0.04] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/85 dark:hover:bg-white/[0.09]'
                        }`}
                      >
                        {saved ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        )}
                        <span>{saved ? t('actionSavedFull') : t('actionSave')}</span>
                      </button>

                      <a
                        href={alt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordStoreClick(currentReel.id)}
                        className="inline-flex h-8 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.09] bg-white px-3.5 text-xs font-semibold text-[#0B0B0F] transition-all ease-comflu hover:bg-black/[0.04] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/[0.1]"
                      >
                        <span>{t('goToStore')}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 30-Day Price Chart + Real/Fake Discount Badge + AI Comment */}
          <PriceHistorySparkline
            valueScore={currentProduct.valueScore}
            trustRating={trustScore}
            worthBreakdown={currentProduct.worthBreakdown}
            priceHistory30d={currentProduct.priceHistory30d}
            priceHistory={regionalHistory}
            currentLowest={lowestTotal}
            aiComment={currentProduct.aiComment || currentReel.aiComment}
          />
        </div>

        {/* Sticky Primary Action Footer */}
        <div className="shrink-0 border-t border-black/[0.07] bg-white px-5 py-3.5 dark:border-white/[0.08] dark:bg-[#111216]">
          {bestOffer && (
            <button
              type="button"
              onClick={() => addProductToBag(currentProduct, bestOffer, currentReel.id)}
              className={`btn-sheen flex h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all ease-comflu active:scale-[0.96] ${
                bestInBag
                  ? 'border border-[#059669]/35 bg-[#059669]/12 text-[#059669] dark:border-[#10B981]/40 dark:bg-[#10B981]/15 dark:text-[#10B981]'
                  : 'bg-[#0B0B0F] text-white shadow-lg hover:bg-[#2563EB] dark:bg-white dark:text-[#070709] dark:hover:bg-zinc-100'
              }`}
            >
              {bestInBag ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{t('savedInBagStore', { store: bestOffer.store })}</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {t('saveWithPrice', {
                      price: formatPrice(lowestTotal),
                      store: bestOffer.store,
                    })}
                  </span>
                </>
              )}
            </button>
          )}
          <p className="mt-2 text-center text-[10px] text-[#71717A] dark:text-[#9CA3AF]/75">
            {t('priceDisclaimer')}
          </p>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
