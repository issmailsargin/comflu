import React, { useState } from 'react';
import {
  ExternalLink,
  ShoppingBag,
  Truck,
  Star,
  Check,
  ArrowDownWideNarrow,
  Zap,
  X,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import {
  formatTime,
  formatUSD,
  getBestOffer,
  getMaxSavings,
  getTotalPrice,
  sortOffers,
} from '../../utils/pricing';
import { MediaImage } from './MediaImage';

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
    isInBag,
  } = useComflu();

  const [sectionTab, setSectionTab] = useState<'stores' | 'dupes'>('stores');

  if (!state.detailsSheetOpen || !activeVideo || !selectedProduct) return null;

  const bestOffer = getBestOffer(selectedProduct.offers);
  const maxSavings = getMaxSavings(selectedProduct.offers);
  const sortedOffers = sortOffers(selectedProduct.offers, state.sortBy, state.inStockOnly);
  const inBag = isInBag(selectedProduct.id);

  return (
    <div className="fixed inset-0 z-[65] flex items-end justify-center bg-black/75 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={() => setDetailsSheetOpen(false)} />

      <div className="animate-sheet-rise relative z-10 flex max-h-[86vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.14] bg-[#0B0B0F] shadow-[0_-24px_70px_rgba(0,0,0,0.9)]">
        {/* Drag Handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-zinc-50">
              Verified Store Deals
            </h2>
            <p className="text-[11px] text-zinc-400">
              Direct merchant checkout · Live price comparison
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDetailsSheetOpen(false)}
            aria-label="Close product sheet"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-zinc-300 transition-colors hover:bg-white/[0.1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Other Tagged Items in This Reel */}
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
                    className={`rounded-2xl border p-2.5 text-left transition-all ${
                      active
                        ? 'border-cyan-400/55 bg-cyan-500/[0.1]'
                        : 'border-white/[0.07] bg-zinc-900/45 hover:border-white/20'
                    }`}
                  >
                    <span className="block font-mono text-[10px] tabular-nums text-zinc-500">
                      {formatTime(item.startTime)}
                    </span>
                    <p className="mt-0.5 truncate text-xs font-medium text-zinc-100">
                      {item.brand}
                    </p>
                    {itemBest && (
                      <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                        {formatUSD(getTotalPrice(itemBest))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Matched Product Summary */}
          <div className="rounded-2xl border border-white/[0.08] bg-zinc-900/45 p-4">
            <div className="flex gap-3.5">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-950">
                <MediaImage
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.name}
                  focalPoint={selectedProduct.focalPoint}
                  scale={1.35}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <span className="font-medium text-cyan-300">{selectedProduct.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {selectedProduct.confidence.toFixed(0)}% match
                  </span>
                </div>
                <h3 className="mt-0.5 font-display text-sm font-semibold leading-snug text-zinc-50">
                  {selectedProduct.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {selectedProduct.description}
                </p>
              </div>
            </div>

            {bestOffer && (
              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3.5">
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Lowest · {bestOffer.store}</span>
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <span className="font-mono text-xl font-bold tabular-nums text-zinc-50">
                      {formatUSD(getTotalPrice(bestOffer))}
                    </span>
                    {maxSavings > 0 && (
                      <span className="text-xs font-medium text-cyan-300">
                        Save {formatUSD(maxSavings)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addProductToBag(selectedProduct, bestOffer, activeVideo.id)}
                    className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                      inBag
                        ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                        : 'border-white/[0.12] bg-white/[0.04] text-zinc-100 hover:bg-white/[0.09]'
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>{inBag ? 'In Bag' : 'Bag'}</span>
                  </button>
                  <a
                    href={bestOffer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-cyan-400 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-300"
                  >
                    <span>Buy Now</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Segmented Section Tabs */}
          {selectedProduct.alternatives.length > 0 && (
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-zinc-900/70 p-1">
              <button
                type="button"
                onClick={() => setSectionTab('stores')}
                className={`h-9 rounded-lg text-xs font-medium transition-all ${
                  sectionTab === 'stores'
                    ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Stores ({selectedProduct.offers.length})
              </button>
              <button
                type="button"
                onClick={() => setSectionTab('dupes')}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all ${
                  sectionTab === 'dupes'
                    ? 'bg-cyan-400 text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                <span>Cheaper Picks ({selectedProduct.alternatives.length})</span>
              </button>
            </div>
          )}

          {/* Stores Tab */}
          {sectionTab === 'stores' && (
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSortBy('lowest-price')}
                    className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                      state.sortBy === 'lowest-price'
                        ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                        : 'border-white/[0.08] bg-zinc-900/50 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <ArrowDownWideNarrow className="h-3 w-3" />
                    <span>Lowest</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('fastest-delivery')}
                    className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                      state.sortBy === 'fastest-delivery'
                        ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                        : 'border-white/[0.08] bg-zinc-900/50 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Zap className="h-3 w-3" />
                    <span>Fastest</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={toggleInStockOnly}
                  className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors ${
                    state.inStockOnly
                      ? 'border-white/25 bg-white/[0.08] text-zinc-100'
                      : 'border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span
                    className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${
                      state.inStockOnly
                        ? 'border-cyan-400 bg-cyan-400 text-zinc-950'
                        : 'border-zinc-600'
                    }`}
                  >
                    {state.inStockOnly && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                  <span>In Stock</span>
                </button>
              </div>

              <div className="space-y-2 pb-2">
                {sortedOffers.map((offer) => {
                  const isBest = bestOffer?.id === offer.id && offer.inStock;
                  return (
                    <div
                      key={offer.id}
                      className={`rounded-2xl border p-3.5 ${
                        isBest
                          ? 'border-amber-400/35 bg-amber-500/[0.05]'
                          : 'border-white/[0.07] bg-zinc-900/45'
                      } ${!offer.inStock ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-sm font-semibold text-zinc-100">
                              {offer.store}
                            </span>
                            {isBest && (
                              <span className="text-[11px] font-medium text-amber-300">
                                · Best deal
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span className="font-mono tabular-nums">
                              {offer.rating.toFixed(1)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <Truck className="h-3 w-3" />
                            <span>{offer.deliveryEstimate}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-mono text-sm font-semibold tabular-nums text-zinc-50">
                            {formatUSD(getTotalPrice(offer))}
                          </span>
                          <p className="text-[10px] text-zinc-400">
                            {offer.shippingCost === 0
                              ? 'Free shipping'
                              : `+${formatUSD(offer.shippingCost)} shipping`}
                          </p>
                        </div>
                      </div>

                      {offer.inStock && (
                        <div className="mt-3 flex items-center justify-end gap-2 border-t border-white/[0.06] pt-2.5">
                          <button
                            type="button"
                            onClick={() => addProductToBag(selectedProduct, offer, activeVideo.id)}
                            className="flex h-8 items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.09]"
                          >
                            <ShoppingBag className="h-3 w-3" />
                            <span>Add to Bag</span>
                          </button>
                          <a
                            href={offer.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-3.5 text-[11px] font-semibold transition-colors ${
                              isBest
                                ? 'bg-cyan-400 text-zinc-950 hover:bg-cyan-300'
                                : 'bg-zinc-100 text-zinc-950 hover:bg-white'
                            }`}
                          >
                            <span>Go to {offer.store}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cheaper Alternatives Tab */}
          {sectionTab === 'dupes' && selectedProduct.alternatives.length > 0 && (
            <div className="space-y-2.5 pb-2">
              {selectedProduct.alternatives.map((alt) => {
                const bestPrice = bestOffer ? getTotalPrice(bestOffer) : 0;
                const pctOff =
                  bestPrice > alt.price
                    ? Math.round(((bestPrice - alt.price) / bestPrice) * 100)
                    : 0;
                return (
                  <div
                    key={alt.id}
                    className="rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.04] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <span className="font-medium text-zinc-200">{alt.brand}</span>
                          <span aria-hidden="true">·</span>
                          <span>{alt.store}</span>
                          {pctOff >= 5 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-semibold text-cyan-300">
                                {pctOff}% less
                              </span>
                            </>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-zinc-50">{alt.name}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{alt.reason}</p>
                      </div>
                      <span className="shrink-0 font-mono text-base font-bold tabular-nums text-cyan-300">
                        {formatUSD(alt.price)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-white/[0.06] pt-2.5">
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
                            shippingCost: 0,
                            deliveryEstimate: '2-Day Shipping',
                            url: alt.url,
                          })
                        }
                        className="flex h-8 items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.09]"
                      >
                        <ShoppingBag className="h-3 w-3" />
                        <span>Bag</span>
                      </button>
                      <a
                        href={alt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-zinc-100 px-3.5 text-[11px] font-semibold text-zinc-950 hover:bg-white"
                      >
                        <span>Shop on {alt.store}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
