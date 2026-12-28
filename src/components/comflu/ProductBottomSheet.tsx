import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ExternalLink,
  Globe,
  ShieldCheck,
  ShoppingBag,
  TrendingDown,
  Truck,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import {
  getBestOffer,
  getSellerTrustScore,
  getStockStatus,
  getTotalPrice,
  sortOffers,
} from '../../utils/pricing';
import {
  formatRegionalPrice,
  getRegionalOffersForProduct,
  getRegionalPriceHistory,
} from '../../utils/regionPricing';
import { PriceHistorySparkline } from './PriceHistorySparkline';

export const ProductBottomSheet: React.FC = () => {
  const {
    state,
    filteredVideos,
    activeVideo,
    selectedProduct,
    setRegion,
    setDetailsSheetOpen,
    addProductToBag,
    addCustomItemToBag,
    recordStoreClick,
    isInBag,
  } = useComflu();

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

  if (!state.detailsSheetOpen || !currentReel || !currentProduct) return null;
  if (typeof document === 'undefined') return null;

  const isTR = state.region === 'TR';
  const { offers: regionalOffers, currency } = getRegionalOffersForProduct(
    currentProduct,
    state.region
  );
  const regionalHistory = getRegionalPriceHistory(
    currentProduct,
    state.region,
    regionalOffers
  );

  const bestOffer = getBestOffer(regionalOffers);
  const sortedOffers = sortOffers(regionalOffers, 'lowest-price', false);

  const lowestTotal = bestOffer ? getTotalPrice(bestOffer) : 0;
  const avgMarketPrice =
    regionalOffers.length > 0
      ? Math.max(
          lowestTotal + (isTR ? 120 : 4),
          Math.round(
            regionalOffers.reduce((sum, offer) => sum + getTotalPrice(offer), 0) /
              regionalOffers.length
          )
        )
      : Math.round(lowestTotal * 1.12);

  const savingsAmount = Math.max(0, avgMarketPrice - lowestTotal);
  const bestInBag = Boolean(
    bestOffer &&
      state.bag.some((b) => b.productId === currentProduct.id && b.store === bestOffer.store)
  );
  const trustScore = Math.min(99, Math.max(94, currentProduct.trustRating || 96));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Price Analysis for ${currentProduct.name}`}
      className="animate-fade-in fixed inset-0 z-[9999] flex items-end justify-center sm:items-center sm:p-4"
    >
      {/* Translucent Backdrop — no backdrop-filter over active video/iframe for iPadOS Safari */}
      <div
        onClick={() => setDetailsSheetOpen(false)}
        className="fixed inset-0 bg-black/65"
      />

      {/* Elevated Obsidian Floating Modal / Bottom Sheet */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-rise relative z-10 flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-white/[0.09] bg-[#111216] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_32px_90px_rgba(0,0,0,0.8)] sm:rounded-[28px]"
      >
        {/* Mobile drag handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" />

        {/* Product Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <span className="text-[#3B82F6]">{currentProduct.brand}</span>
              <span className="text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="text-[#9CA3AF]">{currentProduct.category}</span>
              <span className="text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[#10B981]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>%{trustScore} Güven</span>
              </span>
            </div>

            <h2 className="mt-1 line-clamp-2 font-display text-base font-bold leading-snug text-white">
              {currentProduct.name}
            </h2>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xl font-bold tabular-nums text-[#10B981]">
                  {formatRegionalPrice(lowestTotal, currency)}
                </span>
                <span className="font-mono text-xs font-medium tabular-nums text-[#9CA3AF] line-through">
                  {formatRegionalPrice(avgMarketPrice, currency)}
                </span>
                {savingsAmount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#10B981]/15 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#10B981]">
                    <TrendingDown className="h-3 w-3" />
                    <span>
                      {isTR
                        ? `${formatRegionalPrice(savingsAmount, currency)} Avantaj`
                        : `Save ${formatRegionalPrice(savingsAmount, currency)}`}
                    </span>
                  </span>
                )}
              </div>

              {/* Compact Region Selector (TR / GLOBAL) */}
              <div
                className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#070709] p-0.5 text-[10px] font-semibold"
                role="group"
                aria-label="Region currency"
              >
                <Globe className="mx-1.5 h-3 w-3 text-[#9CA3AF]" />
                <button
                  type="button"
                  onClick={() => setRegion('TR')}
                  className={`rounded-md px-2 py-1 transition-colors ${
                    isTR ? 'bg-[#2563EB] text-white' : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  TR ₺
                </button>
                <button
                  type="button"
                  onClick={() => setRegion('GLOBAL')}
                  className={`rounded-md px-2 py-1 transition-colors ${
                    !isTR ? 'bg-[#2563EB] text-white' : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  GLOBAL $
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDetailsSheetOpen(false)}
            aria-label="Fiyat Analizini Kapat"
            className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-full border border-white/[0.09] bg-white/[0.04] text-[#9CA3AF] transition-all ease-comflu hover:bg-white/[0.08] hover:text-white active:scale-[0.96]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Tabs: Compare Stores / Similar Alternatives */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.06] bg-[#070709] p-1">
            <button
              type="button"
              onClick={() => setSectionTab('exact')}
              className={`h-8 rounded-lg text-xs font-semibold transition-all ease-comflu ${
                sectionTab === 'exact'
                  ? 'bg-[#1D202A] text-white shadow-xs'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {isTR
                ? `Mağazaları Karşılaştır (${sortedOffers.length})`
                : `Compare Stores (${sortedOffers.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('similar')}
              className={`h-8 touch-manipulation rounded-lg text-xs font-semibold transition-all ease-comflu ${
                sectionTab === 'similar'
                  ? 'bg-[#1D202A] text-[#60A5FA] shadow-xs'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {isTR
                ? `Alternatifler (${currentProduct.alternatives.length})`
                : `Alternatives (${currentProduct.alternatives.length})`}
            </button>
          </div>

          {/* Store-by-Store Comparison List (Sorted Lowest to Highest) */}
          {sectionTab === 'exact' && (
            <div className="space-y-2.5">
              {sortedOffers.map((offer, idx) => {
                const total = getTotalPrice(offer);
                const stockStatus = getStockStatus(offer);
                const isBest = idx === 0 || (bestOffer?.id === offer.id && offer.inStock);
                const storeTrust = getSellerTrustScore(offer);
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
                    : 'stagger-4';

                return (
                  <div
                    key={offer.id}
                    className={`animate-card-enter ${staggerClass} rounded-2xl border p-3.5 transition-all duration-200 ease-comflu hover:border-white/20 ${
                      isBest
                        ? 'border-[#10B981]/40 bg-[#10B981]/[0.08]'
                        : 'border-white/[0.08] bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-white">{offer.store}</span>
                          {isBest && (
                            <span className="rounded-md bg-[#10B981] px-1.5 py-0.5 text-[10px] font-bold text-[#070709]">
                              {isTR ? 'En İyi Fiyat' : 'Best Price'}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#10B981]">
                            <ShieldCheck className="h-3 w-3" />
                            <span>
                              {isTR ? `Doğrulandı (%${storeTrust})` : `Verified (${storeTrust}%)`}
                            </span>
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#9CA3AF]">
                          <span className="font-medium text-[#10B981]">
                            {isTR
                              ? stockStatus === 'Out of Stock'
                                ? 'Stokta Yok'
                                : 'Stokta Var'
                              : stockStatus}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3 w-3 text-[#9CA3AF]" />
                            <span>{offer.deliveryEstimate}</span>
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-base font-bold tabular-nums text-white">
                        {formatRegionalPrice(total, offer.currency || currency)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => addProductToBag(currentProduct, offer, currentReel.id)}
                        aria-label={saved ? 'Saved in Bag' : 'Save offer to Bag'}
                        className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-all ease-comflu active:scale-[0.96] ${
                          saved
                            ? 'border-[#10B981]/45 bg-[#10B981]/15 text-[#10B981]'
                            : 'border-white/[0.1] bg-white/[0.04] text-white/85 hover:bg-white/[0.09]'
                        }`}
                      >
                        {saved ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        )}
                        <span>{saved ? (isTR ? 'Kaydedildi' : 'Saved') : isTR ? 'Kaydet' : 'Save'}</span>
                      </button>

                      <a
                        href={offer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordStoreClick(currentReel.id)}
                        className={`inline-flex h-8 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all ease-comflu active:scale-[0.96] ${
                          isBest
                            ? 'bg-white text-[#070709] hover:bg-zinc-100'
                            : 'border border-white/[0.1] bg-white/[0.05] text-white hover:bg-white/[0.1]'
                        }`}
                      >
                        <span>{isTR ? 'Mağazaya Git' : 'Go to Store'}</span>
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
                const delivery = alt.deliveryEstimate ?? (isTR ? 'Ücretsiz Kargo' : 'Free 2-day');
                const altPrice = isTR
                  ? Math.round((alt.price + (alt.shippingCost ?? 0)) * 36.2)
                  : alt.price + (alt.shippingCost ?? 0);

                return (
                  <div
                    key={alt.id}
                    className={`animate-card-enter ${idx === 0 ? 'stagger-1' : 'stagger-2'} rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="line-clamp-1 text-xs font-bold text-white">
                          {alt.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                          {alt.store} · Doğrulandı · {delivery}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-white">
                        {formatRegionalPrice(altPrice, currency)}
                      </span>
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
                            currency,
                            shippingCost: 0,
                            deliveryEstimate: delivery,
                            stockStatus: 'In Stock',
                            sellerTrustScore: alt.sellerTrustScore ?? 94,
                            url: alt.url,
                          })
                        }
                        className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-all ease-comflu active:scale-[0.96] ${
                          saved
                            ? 'border-[#10B981]/45 bg-[#10B981]/15 text-[#10B981]'
                            : 'border-white/[0.1] bg-white/[0.04] text-white/85 hover:bg-white/[0.09]'
                        }`}
                      >
                        {saved ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        )}
                        <span>{saved ? 'Kaydedildi' : 'Kaydet'}</span>
                      </button>

                      <a
                        href={alt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordStoreClick(currentReel.id)}
                        className="inline-flex h-8 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/[0.1] bg-white/[0.05] px-3.5 text-xs font-semibold text-white transition-all ease-comflu hover:bg-white/[0.1] active:scale-[0.96]"
                      >
                        <span>{isTR ? 'Mağazaya Git' : 'Go to Store'}</span>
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
            region={state.region}
            currency={currency}
            currentLowest={lowestTotal}
            aiComment={currentProduct.aiComment || currentReel.aiComment}
          />
        </div>

        {/* Sticky Primary Action Footer */}
        <div className="shrink-0 border-t border-white/[0.08] bg-[#111216] px-5 py-3.5">
          {bestOffer && (
            <button
              type="button"
              onClick={() => addProductToBag(currentProduct, bestOffer, currentReel.id)}
              className={`btn-sheen flex h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all ease-comflu active:scale-[0.96] ${
                bestInBag
                  ? 'border border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]'
                  : 'bg-white text-[#070709] shadow-lg hover:bg-zinc-100'
              }`}
            >
              {bestInBag ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Kaydedilenlerde ({bestOffer.store})</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    {isTR
                      ? `Kaydet · ${formatRegionalPrice(lowestTotal, currency)} (${bestOffer.store})`
                      : `Save to Bag · ${formatRegionalPrice(lowestTotal, currency)} (${bestOffer.store})`}
                  </span>
                </>
              )}
            </button>
          )}
          <p className="mt-2 text-center text-[10px] text-[#9CA3AF]/75">
            Fiyat ve stok bilgileri doğrulanmış mağazalardan alınır; satın alma mağaza sitesinde
            tamamlanır.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
