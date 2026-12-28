import React from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  TrendingDown,
  Truck,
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

export const DesktopPricePanel: React.FC = () => {
  const {
    state,
    filteredVideos,
    activeVideo,
    selectedProduct,
    setRegion,
    addProductToBag,
    recordStoreClick,
    setActiveTab,
  } = useComflu();

  const currentReel = activeVideo ?? filteredVideos[0] ?? state.videos[0] ?? null;
  const currentProduct =
    selectedProduct ??
    currentReel?.taggedProducts[0] ??
    state.videos[0]?.taggedProducts[0] ??
    null;

  if (!currentReel || !currentProduct) return null;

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
  const trustScore = Math.min(99, Math.max(94, currentProduct.trustRating || 96));

  return (
    <aside
      aria-label="Canlı Fiyat Analizi"
      className="hidden h-[94dvh] w-[360px] shrink-0 flex-col overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#111216]/95 text-white shadow-[0_24px_64px_rgba(0,0,0,0.65)] xl:flex"
    >
      {/* Header */}
      <div className="border-b border-white/[0.08] px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
            <span className="text-[#3B82F6]">{currentProduct.brand}</span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>%{trustScore} Güven</span>
            </span>
          </div>

          {/* Region Toggle */}
          <div className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#070709] p-0.5 text-[10px] font-semibold">
            <Globe className="mx-1 h-3 w-3 text-[#9CA3AF]" />
            <button
              type="button"
              onClick={() => setRegion('TR')}
              className={`rounded-md px-2 py-0.5 transition-colors ${
                isTR ? 'bg-[#2563EB] text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              TR ₺
            </button>
            <button
              type="button"
              onClick={() => setRegion('GLOBAL')}
              className={`rounded-md px-2 py-0.5 transition-colors ${
                !isTR ? 'bg-[#2563EB] text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              USD $
            </button>
          </div>
        </div>

        <h2 className="mt-1.5 line-clamp-2 font-display text-base font-bold leading-snug text-white">
          {currentProduct.name}
        </h2>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="font-mono text-2xl font-bold tabular-nums text-[#10B981]">
            {formatRegionalPrice(lowestTotal, currency)}
          </span>
          <span className="font-mono text-xs tabular-nums text-[#9CA3AF] line-through">
            {formatRegionalPrice(avgMarketPrice, currency)}
          </span>
          {savingsAmount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#10B981]/15 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#10B981]">
              <TrendingDown className="h-3 w-3" />
              <span>{formatRegionalPrice(savingsAmount, currency)} Avantaj</span>
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        <div className="space-y-2">
          {sortedOffers.map((offer, idx) => {
            const total = getTotalPrice(offer);
            const isBest = idx === 0 && offer.inStock;
            const trust = getSellerTrustScore(offer);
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
                className={`animate-card-enter ${staggerClass} rounded-2xl border p-3 transition-all duration-200 ease-comflu hover:border-white/20 ${
                  isBest
                    ? 'border-[#10B981]/35 bg-[#10B981]/[0.08]'
                    : 'border-white/[0.08] bg-white/[0.025]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-white">{offer.store}</span>
                      {isBest && (
                        <span className="rounded bg-[#10B981] px-1.5 py-0.5 text-[9px] font-bold text-[#070709]">
                          En İyi Fiyat
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[#9CA3AF]">
                      <span className="text-[#10B981]">
                        {getStockStatus(offer) === 'Out of Stock' ? 'Stok Yok' : 'Stokta'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>%{trust} Güven</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Truck className="h-2.5 w-2.5" />
                        {offer.deliveryEstimate}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-white">
                    {formatRegionalPrice(total, offer.currency || currency)}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => addProductToBag(currentProduct, offer, currentReel.id)}
                    className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition-all ease-comflu active:scale-[0.96] ${
                      saved
                        ? 'border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]'
                        : 'border-white/[0.1] bg-white/[0.04] text-white/85 hover:bg-white/[0.09]'
                    }`}
                  >
                    {saved ? <Check className="h-3 w-3" /> : <ShoppingBag className="h-3 w-3" />}
                    <span>{saved ? 'Kaydedildi' : 'Kaydet'}</span>
                  </button>
                  <a
                    href={offer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordStoreClick(currentReel.id)}
                    className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-all ease-comflu active:scale-[0.96] ${
                      isBest
                        ? 'bg-white text-[#070709] hover:bg-zinc-100'
                        : 'border border-white/[0.1] bg-white/[0.05] text-white hover:bg-white/[0.1]'
                    }`}
                  >
                    <span>Mağazaya Git</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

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

      {/* Footer Quick Scan */}
      <div className="border-t border-white/[0.08] px-5 py-3">
        <button
          type="button"
          onClick={() => setActiveTab('camera')}
          className="btn-sheen flex h-10 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-xs font-semibold text-white transition-all ease-comflu hover:bg-[#3B82F6] active:scale-[0.96]"
        >
          <ScanLine className="h-3.5 w-3.5" />
          <span>Görsel / Fotoğraf ile Tara</span>
        </button>
      </div>
    </aside>
  );
};
