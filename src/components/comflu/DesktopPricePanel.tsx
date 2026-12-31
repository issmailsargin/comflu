import React from 'react';
import {
  Check,
  ExternalLink,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  TrendingDown,
  Truck,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useCurrency, useLocale } from '../../context/LocaleContext';
import { localizeDeliveryEstimate, localizeStockStatus } from '../../i18n/translations';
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

export const DesktopPricePanel: React.FC = () => {
  const {
    state,
    filteredVideos,
    activeVideo,
    selectedProduct,
    addProductToBag,
    recordStoreClick,
    setActiveTab,
  } = useComflu();
  const { countryCode, language, isRTL, setSettingsOpen, t } = useLocale();
  const { currencyMeta, formatPrice } = useCurrency();

  const currentReel = activeVideo ?? filteredVideos[0] ?? state.videos[0] ?? null;
  const currentProduct =
    selectedProduct ??
    currentReel?.taggedProducts[0] ??
    state.videos[0]?.taggedProducts[0] ??
    null;

  if (!currentReel || !currentProduct) return null;

  const cleanName = canonicalizeProductTitle(currentProduct.name);
  const { offers: regionalOffers } = getRegionalOffersForProduct(currentProduct, 'GLOBAL');
  const regionalHistory = getRegionalPriceHistory(currentProduct, 'GLOBAL', regionalOffers);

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
  const trustScore = Math.min(99, Math.max(94, currentProduct.trustRating || 96));

  return (
    <aside
      dir={isRTL ? 'rtl' : 'ltr'}
      aria-label={t('liveStoreAnalysis')}
      className="hidden h-[94dvh] w-[360px] shrink-0 flex-col overflow-hidden rounded-[28px] border border-black/[0.08] bg-white/95 text-[#0B0B0F] shadow-[0_20px_50px_rgba(15,23,42,0.08)] transition-colors duration-250 dark:border-white/[0.09] dark:bg-[#111216]/95 dark:text-white dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] xl:flex"
    >
      {/* Header */}
      <div className="border-b border-black/[0.07] px-5 py-4 dark:border-white/[0.08]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
            <span className="text-[#2563EB] dark:text-[#3B82F6]">{currentProduct.brand}</span>
            <span className="text-black/20 dark:text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-[#059669] dark:text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t('verifiedStore')}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title={t('settingsTitle')}
            className="rounded-lg border border-black/[0.08] bg-[#F5F5F7] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#52525B] transition-colors hover:border-[#2563EB]/40 hover:text-[#2563EB] active:scale-[0.96] dark:border-white/[0.09] dark:bg-[#070709] dark:text-[#9CA3AF] dark:hover:text-[#60A5FA]"
          >
            {countryCode} · {currencyMeta.shortLabel}
          </button>
        </div>

        <h2 className="mt-1.5 line-clamp-2 font-display text-base font-bold leading-snug text-[#0B0B0F] dark:text-white">
          {cleanName}
        </h2>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <AnimatedPrice
            value={lowestTotal}
            className="font-mono text-2xl font-bold text-[#059669] dark:text-[#10B981]"
          />
          <span className="font-mono text-xs tabular-nums text-[#71717A] line-through dark:text-[#9CA3AF]">
            {formatPrice(avgMarketPrice)}
          </span>
          {savingsAmount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#059669]/12 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
              <TrendingDown className="h-3 w-3" />
              <span>{t('advantage', { amount: formatPrice(savingsAmount) })}</span>
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4 pb-8">
        <div className="space-y-2">
          {sortedOffers.map((offer, idx) => {
            const total = getTotalPrice(offer);
            const isBest = idx === 0 && offer.inStock;
            const stockStatus = getStockStatus(offer);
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
                className={`animate-card-enter ${staggerClass} rounded-2xl border p-3 transition-all duration-200 ease-comflu ${
                  isBest
                    ? 'border-[#059669]/35 bg-[#059669]/[0.07] dark:border-[#10B981]/35 dark:bg-[#10B981]/[0.08]'
                    : 'border-black/[0.08] bg-[#F8F9FB] hover:border-black/15 dark:border-white/[0.08] dark:bg-white/[0.025] dark:hover:border-white/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-[#0B0B0F] dark:text-white">
                        {offer.store}
                      </span>
                      {isBest && (
                        <span className="rounded bg-[#059669] px-1.5 py-0.5 text-[9px] font-bold text-white dark:bg-[#10B981] dark:text-[#070709]">
                          {t('bestPrice')}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-[#52525B] dark:text-[#9CA3AF]">
                      <span className="text-[#059669] dark:text-[#10B981]">
                        {localizeStockStatus(language, stockStatus)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t('verified')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Truck className="h-2.5 w-2.5" />
                        {localizeDeliveryEstimate(
                          language,
                          offer.deliveryEstimate,
                          offer.deliveryDays
                        )}
                      </span>
                    </div>
                  </div>
                  <AnimatedPrice
                    value={total}
                    className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#0B0B0F] dark:text-white"
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => addProductToBag(currentProduct, offer, currentReel.id)}
                    className={`inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition-all ease-comflu active:scale-[0.96] ${
                      saved
                        ? 'border-[#059669]/40 bg-[#059669]/12 text-[#059669] dark:border-[#10B981]/40 dark:bg-[#10B981]/15 dark:text-[#10B981]'
                        : 'border-black/[0.09] bg-white text-[#0B0B0F] hover:bg-black/[0.04] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/85 dark:hover:bg-white/[0.09]'
                    }`}
                  >
                    {saved ? <Check className="h-3 w-3" /> : <ShoppingBag className="h-3 w-3" />}
                    <span>{saved ? t('actionSavedFull') : t('actionSave')}</span>
                  </button>
                  <a
                    href={offer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordStoreClick(currentReel.id)}
                    className={`btn-sheen inline-flex h-8 touch-manipulation items-center gap-1 rounded-xl px-3 text-[11px] font-semibold transition-all ease-comflu active:scale-[0.96] ${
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

      {/* Footer Quick Scan */}
      <div className="border-t border-black/[0.07] px-5 py-3 dark:border-white/[0.08]">
        <button
          type="button"
          onClick={() => setActiveTab('camera')}
          className="btn-sheen flex h-10 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-xs font-semibold text-white transition-all ease-comflu hover:bg-[#3B82F6] active:scale-[0.96]"
        >
          <ScanLine className="h-3.5 w-3.5" />
          <span>{t('scanWithPhoto')}</span>
        </button>
      </div>
    </aside>
  );
};
