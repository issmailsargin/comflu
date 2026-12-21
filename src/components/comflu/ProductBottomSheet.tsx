import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import {
  formatUSD,
  getBestOffer,
  getStockStatus,
  getTotalPrice,
  sortOffers,
} from '../../utils/pricing';

export const ProductBottomSheet: React.FC = () => {
  const {
    state,
    activeVideo,
    selectedProduct,
    setDetailsSheetOpen,
    addProductToBag,
    addCustomItemToBag,
    recordStoreClick,
    isInBag,
  } = useComflu();

  const [sectionTab, setSectionTab] = useState<'exact' | 'similar'>('exact');

  if (!state.detailsSheetOpen || !activeVideo || !selectedProduct) return null;

  const bestOffer = getBestOffer(selectedProduct.offers);
  const sortedOffers = sortOffers(selectedProduct.offers, 'lowest-price', false);

  const avgMarketPrice =
    selectedProduct.offers.length > 0
      ? Math.round(
          selectedProduct.offers.reduce((sum, offer) => sum + getTotalPrice(offer), 0) /
            selectedProduct.offers.length
        )
      : bestOffer
      ? getTotalPrice(bestOffer)
      : 0;

  const lowestTotal = bestOffer ? getTotalPrice(bestOffer) : 0;

  const panelInner = (
    <>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
        <div className="min-w-0">
          <span className="block text-[11px] font-semibold text-blue-600">
            Price Analysis
          </span>
          <h2 className="mt-0.5 line-clamp-2 font-display text-sm font-bold leading-snug text-slate-950">
            {selectedProduct.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setDetailsSheetOpen(false)}
          aria-label="Close Price Analysis"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
        {/* Clean Tabs: Exact Match / Similar Match */}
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
            Exact Match ({selectedProduct.offers.length})
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('similar')}
            className={`h-8 rounded-lg text-xs font-semibold transition-all ${
              sectionTab === 'similar'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Similar Match ({selectedProduct.alternatives.length})
          </button>
        </div>

        {/* Compact Price Insight Bar */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-2.5">
          <div>
            <span className="block text-[10px] font-medium text-slate-500">Lowest Price</span>
            <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-emerald-700">
              {formatUSD(lowestTotal)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-medium text-slate-500">Avg. Market</span>
            <span className="mt-0.5 block font-mono text-sm font-bold tabular-nums text-slate-900">
              {formatUSD(avgMarketPrice)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-medium text-slate-500">Trust Score</span>
            <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-slate-900">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>{selectedProduct.trustRating}%</span>
            </span>
          </div>
        </div>

        {/* Exact Match Store Rows */}
        {sectionTab === 'exact' && (
          <div className="space-y-2">
            {sortedOffers.map((offer) => {
              const total = getTotalPrice(offer);
              const stockStatus = getStockStatus(offer);
              const isBest = bestOffer?.id === offer.id && offer.inStock;
              const isOutOfStock = stockStatus === 'Out of Stock';
              const saved = state.bag.some(
                (b) => b.productId === selectedProduct.id && b.store === offer.store
              );

              const stockClass =
                stockStatus === 'In Stock'
                  ? 'bg-emerald-50 text-emerald-700'
                  : stockStatus === 'Low Stock'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-slate-100 text-slate-500';

              return (
                <div
                  key={offer.id}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    isBest
                      ? 'border-emerald-200 bg-emerald-50/35'
                      : 'border-slate-200/90 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-slate-950">
                        {offer.store}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${stockClass}`}
                      >
                        {stockStatus}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-slate-950">
                      {formatUSD(total)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1 truncate text-[11px] text-slate-500">
                      <Truck className="h-3 w-3 shrink-0 text-slate-400" />
                      <span className="truncate">{offer.deliveryEstimate}</span>
                    </span>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => addProductToBag(selectedProduct, offer, activeVideo.id)}
                        aria-label={saved ? 'Saved in Bag' : 'Add to Bag'}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all active:scale-95 disabled:opacity-45 ${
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
                        <span>{saved ? 'Saved' : 'Bag'}</span>
                      </button>

                      <a
                        href={offer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (isOutOfStock) e.preventDefault();
                          else recordStoreClick(activeVideo.id);
                        }}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                          isOutOfStock
                            ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                            : isBest
                            ? 'bg-slate-950 text-white hover:bg-blue-600'
                            : 'border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <span>Visit</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Similar Match Alternatives */}
        {sectionTab === 'similar' && (
          <div className="space-y-2">
            {selectedProduct.alternatives.length === 0 ? (
              <p className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-center text-xs text-slate-500">
                No similar alternatives listed for this item.
              </p>
            ) : (
              selectedProduct.alternatives.map((alt) => {
                const saved = isInBag(alt.id);
                const stockStatus = alt.stockStatus ?? 'In Stock';
                const delivery = alt.deliveryEstimate ?? 'Free 2-Day Shipping';
                const stockClass =
                  stockStatus === 'In Stock'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700';

                return (
                  <div
                    key={alt.id}
                    className="rounded-xl border border-slate-200/90 bg-white p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="line-clamp-1 text-xs font-bold text-slate-950">
                          {alt.name}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="text-[11px] font-medium text-slate-600">
                            {alt.store}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${stockClass}`}
                          >
                            {stockStatus}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-slate-950">
                        {formatUSD(alt.price + (alt.shippingCost ?? 0))}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1 truncate text-[11px] text-slate-500">
                        <Truck className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{delivery}</span>
                      </span>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            addCustomItemToBag({
                              productId: alt.id,
                              productName: alt.name,
                              brand: alt.brand,
                              imageUrl: selectedProduct.imageUrl,
                              focalPoint: selectedProduct.focalPoint,
                              store: alt.store,
                              price: alt.price,
                              shippingCost: alt.shippingCost ?? 0,
                              deliveryEstimate: delivery,
                              stockStatus,
                              sellerTrustScore: alt.sellerTrustScore ?? 93,
                              url: alt.url,
                            })
                          }
                          aria-label={saved ? 'Saved in Bag' : 'Add to Bag'}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all active:scale-95 ${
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
                          <span>{saved ? 'Saved' : 'Bag'}</span>
                        </button>

                        <a
                          href={alt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => recordStoreClick(activeVideo.id)}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 transition-all hover:bg-slate-100 active:scale-95"
                        >
                          <span>Visit</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Subtle One-Line Transparency Disclaimer */}
      <p className="shrink-0 border-t border-slate-100 bg-white px-4 py-2 text-center text-[10px] text-slate-400">
        Prices and stock are informational; Comflu redirects to third-party stores.
      </p>
    </>
  );

  return (
    <>
      {/* Tablet & Desktop (md:+): Collapsible Fixed-Width Side Panel Beside Video */}
      <aside
        aria-label="Price Analysis"
        className="animate-fade-in hidden h-full w-[340px] shrink-0 flex-col border-l border-slate-200 bg-white md:flex lg:w-[380px]"
      >
        {panelInner}
      </aside>

      {/* Mobile (< md): Compact Slide-Up Drawer (max-h-[65dvh]) */}
      <div className="animate-fade-in fixed inset-0 z-[65] flex items-end justify-center bg-slate-950/35 backdrop-blur-[2px] md:hidden">
        <div className="fixed inset-0" onClick={() => setDetailsSheetOpen(false)} />
        <div className="animate-sheet-rise relative z-10 flex max-h-[65dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_50px_rgba(15,23,42,0.18)]">
          <div className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-slate-200" />
          {panelInner}
        </div>
      </div>
    </>
  );
};
