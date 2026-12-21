import React, { useState } from 'react';
import {
  ExternalLink,
  ShoppingBag,
  Check,
  ArrowDownWideNarrow,
  Zap,
  X,
  ShieldCheck,
  Tag,
  Clock,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import {
  buildComparisonUrls,
  formatTime,
  formatUSD,
  formatUpdatedTimestamp,
  getBestOffer,
  getMaxSavings,
  getSellerTrustScore,
  getStockStatus,
  getTotalPrice,
  sortOffers,
} from '../../utils/pricing';
import { MediaImage } from './MediaImage';
import { PriceHistorySparkline } from './PriceHistorySparkline';
import { ProductMatchCard } from './ProductMatchCard';

export const ProductBottomSheet: React.FC = () => {
  const {
    state,
    activeVideo,
    selectedProduct,
    scanAtPoint,
    setSortBy,
    toggleInStockOnly,
    setDetailsSheetOpen,
    addProductToBag,
    addCustomItemToBag,
    recordStoreClick,
    isInBag,
  } = useComflu();

  const [sectionTab, setSectionTab] = useState<'exact' | 'similar'>('exact');

  if (!state.detailsSheetOpen || !activeVideo || !selectedProduct) return null;

  const bestOffer = getBestOffer(selectedProduct.offers);
  const maxSavings = getMaxSavings(selectedProduct.offers);
  const sortedOffers = sortOffers(selectedProduct.offers, state.sortBy, state.inStockOnly);
  const inBag = isInBag(selectedProduct.id);
  const { googleShoppingUrl, amazonUrl } = buildComparisonUrls(
    `${selectedProduct.brand} ${selectedProduct.name}`
  );

  return (
    <div className="animate-fade-in fixed inset-0 z-[65] flex items-end justify-center bg-slate-950/40 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={() => setDetailsSheetOpen(false)} />

      <div className="animate-sheet-rise relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white shadow-[0_-24px_70px_rgba(15,23,42,0.18)]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-200" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-950">
              Exact Match &amp; Price Comparison
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
              <Clock className="h-3 w-3 shrink-0 text-slate-400" />
              <span>Updated: {formatUpdatedTimestamp(selectedProduct.priceUpdatedAt)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDetailsSheetOpen(false)}
            aria-label="Close product panel"
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          {activeVideo.taggedProducts.length > 1 && (
            <div className="grid grid-cols-3 gap-2">
              {activeVideo.taggedProducts.map((item) => {
                const active = selectedProduct.id === item.id;
                const itemBest = getBestOffer(item.offers);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const cx = item.hotspot.x + item.hotspot.width / 2;
                      const cy = item.hotspot.y + item.hotspot.height / 2;
                      scanAtPoint(activeVideo.id, cx, cy, true);
                    }}
                    className={`rounded-2xl border p-2.5 text-left transition-all active:scale-95 ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                        : 'border-slate-200/80 bg-slate-50/80 hover:border-slate-300'
                    }`}
                  >
                    <span className="block font-mono text-[10px] tabular-nums text-slate-400">
                      {formatTime(item.startTime)}
                    </span>
                    <p className="mt-0.5 truncate text-xs font-bold text-slate-900">{item.brand}</p>
                    {itemBest && (
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-emerald-600">
                        {formatUSD(getTotalPrice(itemBest))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Matched Product Summary Card */}
          <div className="animate-card-enter rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4">
            <div className="flex gap-3.5">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
                <MediaImage
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.name}
                  focalPoint={selectedProduct.focalPoint}
                  scale={1.35}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                  <span className="text-blue-600">{selectedProduct.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-emerald-600">
                    {selectedProduct.confidence.toFixed(1)}% match
                  </span>
                </div>
                <h3 className="mt-0.5 line-clamp-2 font-display text-sm font-bold leading-snug text-slate-950">
                  {selectedProduct.name}
                </h3>
                {selectedProduct.variant && (
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                    {selectedProduct.variant}
                  </p>
                )}
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {selectedProduct.description}
                </p>
              </div>
            </div>

            {bestOffer && (
              <div className="mt-3.5 space-y-3 border-t border-slate-200/80 pt-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/90 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        <ShieldCheck className="h-3 w-3" />
                        Best Price
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600">
                        {bestOffer.store} · {getStockStatus(bestOffer)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-xl font-bold tabular-nums text-slate-950">
                        {formatUSD(getTotalPrice(bestOffer))}
                      </span>
                      {maxSavings > 0 && (
                        <span className="text-xs font-semibold text-emerald-600">
                          Save {formatUSD(maxSavings)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => addProductToBag(selectedProduct, bestOffer, activeVideo.id)}
                      className={`flex h-11 min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-all active:scale-95 ${
                        inBag
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>{inBag ? 'Saved in Bag' : 'Add to Saved Bag'}</span>
                    </button>
                    <a
                      href={bestOffer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => recordStoreClick(activeVideo.id)}
                      className="flex h-11 min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-950 px-4 text-xs font-semibold text-white transition-all hover:bg-blue-600 active:scale-95"
                    >
                      <span>Go to Store</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                {/* Live International Price Verification Links */}
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={googleShoppingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-800 transition-all hover:border-blue-400 hover:text-blue-700 active:scale-95"
                  >
                    <span>Google Shopping</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={amazonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-800 transition-all hover:border-blue-400 hover:text-blue-700 active:scale-95"
                  >
                    <span>Amazon Live</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Value Score, Breakdown, Trust & 30-Day Price Trend */}
          <PriceHistorySparkline
            valueScore={selectedProduct.valueScore}
            trustRating={selectedProduct.trustRating}
            worthBreakdown={selectedProduct.worthBreakdown}
            priceHistory30d={selectedProduct.priceHistory30d}
          />

          {/* Segmented Section Tabs: Exact Match vs Similar Match */}
          {selectedProduct.alternatives.length > 0 && (
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSectionTab('exact')}
                className={`h-9 rounded-lg text-xs font-semibold transition-all ${
                  sectionTab === 'exact'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Exact Match ({selectedProduct.offers.length})
              </button>
              <button
                type="button"
                onClick={() => setSectionTab('similar')}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-all ${
                  sectionTab === 'similar'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                <span>Similar Match ({selectedProduct.alternatives.length})</span>
              </button>
            </div>
          )}

          {/* Exact Match Offers */}
          {sectionTab === 'exact' && (
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSortBy('lowest-price')}
                    className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                      state.sortBy === 'lowest-price'
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <ArrowDownWideNarrow className="h-3 w-3" />
                    <span>Lowest Price</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('fastest-delivery')}
                    className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                      state.sortBy === 'fastest-delivery'
                        ? 'border-slate-950 bg-slate-950 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Zap className="h-3 w-3" />
                    <span>Fastest</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={toggleInStockOnly}
                  className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                    state.inStockOnly
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <span
                    className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${
                      state.inStockOnly
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300'
                    }`}
                  >
                    {state.inStockOnly && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                  <span>In Stock</span>
                </button>
              </div>

              <div className="space-y-2.5 pb-2">
                {sortedOffers.map((offer, idx) => {
                  const isBest = bestOffer?.id === offer.id && offer.inStock;
                  const staggerClass =
                    idx === 0
                      ? 'stagger-1'
                      : idx === 1
                      ? 'stagger-2'
                      : idx === 2
                      ? 'stagger-3'
                      : 'stagger-4';
                  const stockStatus = getStockStatus(offer);
                  const trustScore = getSellerTrustScore(offer);
                  return (
                    <ProductMatchCard
                      key={offer.id}
                      store={offer.store}
                      sellerName={offer.sellerName}
                      price={offer.price}
                      shippingCost={offer.shippingCost}
                      deliveryEstimate={offer.deliveryEstimate}
                      stockStatus={stockStatus}
                      sellerTrustScore={trustScore}
                      rating={offer.rating}
                      isBestPrice={isBest}
                      isSponsored={offer.isSponsored}
                      isAffiliate={offer.isAffiliate}
                      inBag={state.bag.some(
                        (b) => b.productId === selectedProduct.id && b.store === offer.store
                      )}
                      url={offer.url}
                      staggerClass={staggerClass}
                      onStoreClick={() => recordStoreClick(activeVideo.id)}
                      onSaveToBag={() => addProductToBag(selectedProduct, offer, activeVideo.id)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Similar Match Alternatives */}
          {sectionTab === 'similar' && selectedProduct.alternatives.length > 0 && (
            <div className="space-y-2.5 pb-2">
              {selectedProduct.alternatives.map((alt, idx) => {
                const bestPrice = bestOffer ? getTotalPrice(bestOffer) : 0;
                const pctOff =
                  bestPrice > alt.price
                    ? Math.round(((bestPrice - alt.price) / bestPrice) * 100)
                    : 0;
                const staggerClass =
                  idx === 0 ? 'stagger-1' : idx === 1 ? 'stagger-2' : 'stagger-3';
                const stockStatus = alt.stockStatus ?? 'In Stock';
                const trustScore = alt.sellerTrustScore ?? 93;
                const delivery = alt.deliveryEstimate ?? '2-Day Shipping';

                return (
                  <ProductMatchCard
                    key={alt.id}
                    title={alt.name}
                    subtitle={alt.reason}
                    store={alt.store}
                    sellerName={alt.brand}
                    price={alt.price}
                    shippingCost={alt.shippingCost ?? 0}
                    deliveryEstimate={delivery}
                    stockStatus={stockStatus}
                    sellerTrustScore={trustScore}
                    isSimilarMatch
                    savingsPercent={pctOff}
                    isSponsored={alt.isSponsored}
                    isAffiliate={alt.isAffiliate}
                    inBag={isInBag(alt.id)}
                    url={alt.url}
                    staggerClass={staggerClass}
                    onStoreClick={() => recordStoreClick(activeVideo.id)}
                    onSaveToBag={() =>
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
                        sellerTrustScore: trustScore,
                        url: alt.url,
                      })
                    }
                  />
                );
              })}
            </div>
          )}

          {/* Transparency Note */}
          <p className="rounded-xl border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-center text-[10px] leading-relaxed text-slate-500">
            Prices and stock information are for informational purposes only. Comflu does not sell
            products directly and redirects users to third-party stores.
          </p>
        </div>
      </div>
    </div>
  );
};
