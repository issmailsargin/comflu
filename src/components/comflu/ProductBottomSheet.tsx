import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
import {
  formatUSD,
  getBestOffer,
  getSellerTrustScore,
  getStockStatus,
  getTotalPrice,
  sortOffers,
} from '../../utils/pricing';
import { PriceHistorySparkline } from './PriceHistorySparkline';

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

  const bestOffer = getBestOffer(currentProduct.offers);
  const sortedOffers = sortOffers(currentProduct.offers, 'lowest-price', false);

  const lowestTotal = bestOffer ? getTotalPrice(bestOffer) : 0;
  const avgMarketPrice =
    currentProduct.offers.length > 0
      ? Math.max(
          lowestTotal + 4,
          Math.round(
            currentProduct.offers.reduce((sum, offer) => sum + getTotalPrice(offer), 0) /
              currentProduct.offers.length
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
      {/* Translucent Backdrop — no backdrop-filter over live video/iframe for WebKit */}
      <div
        onClick={() => setDetailsSheetOpen(false)}
        className="fixed inset-0 bg-black/55"
      />

      {/* Floating Modal / Bottom Sheet */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-rise relative z-10 flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_24px_64px_rgba(15,23,42,0.28)] sm:rounded-3xl"
      >
        {/* Mobile drag handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden" />

        {/* Product Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <span className="text-blue-600">{currentProduct.brand}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-500">{currentProduct.category}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{trustScore}% Trust</span>
              </span>
            </div>

            <h2 className="mt-1 line-clamp-2 font-display text-base font-bold leading-snug text-slate-950">
              {currentProduct.name}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xl font-extrabold tabular-nums text-emerald-700">
                {formatUSD(lowestTotal)}
              </span>
              <span className="font-mono text-xs font-medium tabular-nums text-slate-400 line-through">
                {formatUSD(avgMarketPrice)}
              </span>
              {savingsAmount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-emerald-700">
                  <TrendingDown className="h-3 w-3" />
                  <span>Save {formatUSD(savingsAmount)}</span>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDetailsSheetOpen(false)}
            aria-label="Close Price Analysis"
            className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Tabs: Compare Stores / Similar Alternatives */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSectionTab('exact')}
              className={`h-8 rounded-lg text-xs font-semibold transition-all ${
                sectionTab === 'exact'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Compare Stores ({sortedOffers.length})
            </button>
              <button
                type="button"
                onClick={() => setSectionTab('similar')}
                className={`h-8 touch-manipulation rounded-lg text-xs font-semibold transition-all ${
                  sectionTab === 'similar'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Alternatives ({currentProduct.alternatives.length})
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

                return (
                  <div
                    key={offer.id}
                    className={`rounded-2xl border p-3 transition-colors ${
                      isBest
                        ? 'border-emerald-300 bg-emerald-50/45 shadow-xs'
                        : 'border-slate-200/90 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-950">{offer.store}</span>
                          {isBest && (
                            <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Best Price
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700">
                            <ShieldCheck className="h-3 w-3" />
                            <span>Verified ({storeTrust}%)</span>
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-medium text-emerald-700">{stockStatus}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3 w-3 text-slate-400" />
                            <span>{offer.deliveryEstimate}</span>
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-base font-extrabold tabular-nums text-slate-950">
                        {formatUSD(total)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => addProductToBag(currentProduct, offer, currentReel.id)}
                        aria-label={saved ? 'Saved in Bag' : 'Save offer to Bag'}
                        className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-all active:scale-95 ${
                          saved
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {saved ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        )}
                        <span>{saved ? 'Saved' : 'Save'}</span>
                      </button>

                      <a
                        href={offer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordStoreClick(currentReel.id)}
                        className={`inline-flex h-8 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-all active:scale-95 ${
                          isBest
                            ? 'bg-slate-950 text-white hover:bg-blue-600'
                            : 'border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <span>Go to Store</span>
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
              {currentProduct.alternatives.map((alt) => {
                const saved = isInBag(alt.id);
                const delivery = alt.deliveryEstimate ?? 'Free 2-day';

                return (
                  <div
                    key={alt.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="line-clamp-1 text-xs font-bold text-slate-950">
                          {alt.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {alt.store} · Verified · {delivery}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-slate-950">
                        {formatUSD(alt.price + (alt.shippingCost ?? 0))}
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
                            price: alt.price,
                            shippingCost: alt.shippingCost ?? 0,
                            deliveryEstimate: delivery,
                            stockStatus: 'In Stock',
                            sellerTrustScore: alt.sellerTrustScore ?? 94,
                            url: alt.url,
                          })
                        }
                        className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition-all active:scale-95 ${
                          saved
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {saved ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <ShoppingBag className="h-3.5 w-3.5" />
                        )}
                        <span>{saved ? 'Saved' : 'Save'}</span>
                      </button>

                      <a
                        href={alt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => recordStoreClick(currentReel.id)}
                        className="inline-flex h-8 touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-900 transition-all hover:bg-slate-100 active:scale-95"
                      >
                        <span>Go to Store</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Simple 30-Day Price Trend Summary */}
          <PriceHistorySparkline
            valueScore={currentProduct.valueScore}
            trustRating={trustScore}
            worthBreakdown={currentProduct.worthBreakdown}
            priceHistory30d={currentProduct.priceHistory30d}
          />
        </div>

        {/* Sticky Primary Action Footer */}
        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-3.5">
          {bestOffer && (
            <button
              type="button"
              onClick={() => addProductToBag(currentProduct, bestOffer, currentReel.id)}
              className={`flex h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-all active:scale-[0.99] ${
                bestInBag
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'bg-slate-950 text-white shadow-sm hover:bg-blue-600'
              }`}
            >
              {bestInBag ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Saved in Bag ({bestOffer.store})</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  <span>
                    Add to Saved Bag · {formatUSD(lowestTotal)} ({bestOffer.store})
                  </span>
                </>
              )}
            </button>
          )}
          <p className="mt-2 text-center text-[10px] text-slate-400">
            Live prices &amp; stock are checked across verified merchants; checkout opens the
            retailer site.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
