import React from 'react';
import { ExternalLink, ShieldCheck, ShoppingBag, Star, Truck, Check } from 'lucide-react';
import { StockStatus, StoreName } from '../../types/commerce';
import { useCurrency, useLocale } from '../../context/LocaleContext';
import { localizeDeliveryEstimate, localizeStockStatus } from '../../i18n/translations';
import { AnimatedPrice } from './AnimatedPrice';

export interface ProductMatchCardProps {
  title?: string;
  subtitle?: string;
  store: StoreName | string;
  sellerName?: string;
  price: number;
  shippingCost?: number;
  deliveryEstimate: string;
  stockStatus: StockStatus;
  sellerTrustScore: number;
  rating?: number;
  isBestPrice?: boolean;
  isSimilarMatch?: boolean;
  savingsPercent?: number;
  isSponsored?: boolean;
  isAffiliate?: boolean;
  inBag?: boolean;
  url: string;
  onSaveToBag?: () => void;
  onStoreClick?: () => void;
  staggerClass?: string;
}

export const ProductMatchCard: React.FC<ProductMatchCardProps> = ({
  title,
  subtitle,
  store,
  sellerName,
  price,
  shippingCost = 0,
  deliveryEstimate,
  stockStatus,
  sellerTrustScore,
  rating,
  isBestPrice = false,
  isSimilarMatch = false,
  savingsPercent = 0,
  isSponsored = false,
  isAffiliate = false,
  inBag = false,
  url,
  onSaveToBag,
  onStoreClick,
  staggerClass = '',
}) => {
  const { language, t } = useLocale();
  const { formatPrice } = useCurrency();
  const totalPrice = price + shippingCost;
  const isOutOfStock = stockStatus === 'Out of Stock';

  const stockBadgeStyles =
    stockStatus === 'In Stock'
      ? 'border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
      : stockStatus === 'Low Stock'
      ? 'border-amber-500/25 bg-amber-500/12 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
      : 'border-black/10 bg-black/[0.04] text-[#52525B] dark:border-white/10 dark:bg-white/5 dark:text-white/45';

  return (
    <article
      className={`animate-card-enter ${staggerClass} ease-comflu rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${
        isBestPrice && !isOutOfStock
          ? 'border-emerald-500/35 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.07]'
          : isSimilarMatch
          ? 'border-[#2563EB]/25 bg-[#2563EB]/[0.05] dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/[0.08]'
          : 'border-black/[0.08] bg-white hover:border-black/[0.15] dark:border-white/[0.08] dark:bg-[#16181E] dark:hover:border-white/[0.16]'
      } ${isOutOfStock ? 'opacity-65' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Store + Badges Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-sm font-bold text-[#0B0B0F] dark:text-white">
              {store}
            </span>

            {isBestPrice && !isOutOfStock && (
              <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-500 dark:text-[#070709]">
                {t('bestPrice')}
              </span>
            )}

            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${stockBadgeStyles}`}
            >
              {localizeStockStatus(language, stockStatus)}
            </span>

            {savingsPercent >= 5 && (
              <span className="rounded-md border border-[#2563EB]/25 bg-[#2563EB]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#2563EB] dark:border-[#3B82F6]/25 dark:bg-[#2563EB]/15 dark:text-[#60A5FA]">
                {t('percentCheaper', { pct: savingsPercent })}
              </span>
            )}

            {isSponsored && (
              <span className="rounded-md border border-black/10 bg-black/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-[#52525B] dark:border-white/10 dark:bg-white/5 dark:text-[#9CA3AF]">
                {t('sponsored')}
              </span>
            )}

            {isAffiliate && !isSponsored && (
              <span className="rounded-md border border-black/10 bg-black/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-[#52525B] dark:border-white/10 dark:bg-white/5 dark:text-[#9CA3AF]">
                {t('affiliate')}
              </span>
            )}
          </div>

          {title && (
            <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-[#0B0B0F] dark:text-white">
              {title}
            </h3>
          )}

          {subtitle && (
            <p className="mt-0.5 text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
              {subtitle}
            </p>
          )}

          {/* Shipping & Seller Trust Meta */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1 font-medium text-[#0B0B0F]/85 dark:text-white/85">
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="font-mono tabular-nums">{sellerTrustScore}%</span>
              <span>{t('trustLabel')}</span>
              {sellerName ? ` (${sellerName})` : ''}
            </span>

            {typeof rating === 'number' && (
              <>
                <span className="text-black/20 dark:text-white/20" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#0B0B0F]/80 dark:text-white/80">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span className="font-mono tabular-nums">{rating.toFixed(1)}</span>
                </span>
              </>
            )}

            <span className="text-black/20 dark:text-white/20" aria-hidden="true">
              ·
            </span>

            <span className="inline-flex items-center gap-1">
              <Truck className="h-3 w-3 shrink-0 text-[#52525B]/70 dark:text-white/40" />
              <span>{localizeDeliveryEstimate(language, deliveryEstimate)}</span>
            </span>
          </div>
        </div>

        {/* Right: Total Price */}
        <div className="shrink-0 text-right">
          <AnimatedPrice
            value={totalPrice}
            className="block font-mono text-base font-bold tabular-nums text-[#0B0B0F] dark:text-white"
          />
          <span className="block text-[10px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
            {shippingCost === 0
              ? t('freeShipping')
              : t('shippingPlus', { amount: formatPrice(shippingCost) })}
          </span>
        </div>
      </div>

      {/* Compact Actions */}
      <div className="mt-3 flex items-center justify-end gap-2 border-t border-black/[0.06] pt-2.5 dark:border-white/[0.07]">
        {onSaveToBag && (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={onSaveToBag}
            className={`ease-comflu inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45 ${
              inBag
                ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-black/[0.09] bg-black/[0.03] text-[#0B0B0F]/85 hover:bg-black/[0.07] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/85 dark:hover:bg-white/[0.1]'
            }`}
          >
            {inBag ? <Check className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
            <span>{inBag ? t('actionSavedFull') : t('actionSave')}</span>
          </button>
        )}

        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={isOutOfStock}
          onClick={(e) => {
            if (isOutOfStock) {
              e.preventDefault();
            } else {
              onStoreClick?.();
            }
          }}
          className={`ease-comflu inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.96] ${
            isOutOfStock
              ? 'cursor-not-allowed bg-black/[0.05] text-[#52525B]/60 dark:bg-white/5 dark:text-white/35'
              : isBestPrice
              ? 'btn-sheen bg-[#0B0B0F] text-white hover:bg-[#2563EB] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white'
              : 'border border-black/[0.1] bg-black/[0.04] text-[#0B0B0F] hover:bg-black/[0.09] dark:border-white/[0.12] dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.14]'
          }`}
        >
          <span>{isOutOfStock ? t('outOfStock') : t('goToStore')}</span>
          {!isOutOfStock && <ExternalLink className="h-3 w-3" />}
        </a>
      </div>
    </article>
  );
};
