import React from 'react';
import { ExternalLink, ShieldCheck, ShoppingBag, Star, Truck, Check } from 'lucide-react';
import { StockStatus, StoreName } from '../../types/commerce';
import { formatUSD } from '../../utils/pricing';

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
  const totalPrice = price + shippingCost;
  const isOutOfStock = stockStatus === 'Out of Stock';

  const stockBadgeStyles =
    stockStatus === 'In Stock'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
      : stockStatus === 'Low Stock'
      ? 'bg-amber-50 text-amber-800 border-amber-200/80'
      : 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <article
      className={`animate-card-enter ${staggerClass} rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs ${
        isBestPrice && !isOutOfStock
          ? 'border-emerald-200 bg-emerald-50/40'
          : isSimilarMatch
          ? 'border-blue-100 bg-blue-50/35'
          : 'border-slate-200/90 bg-white'
      } ${isOutOfStock ? 'opacity-70' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Store + Badges Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-sm font-bold text-slate-950">{store}</span>

            {isBestPrice && !isOutOfStock && (
              <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                Best Price
              </span>
            )}

            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${stockBadgeStyles}`}
            >
              {stockStatus}
            </span>

            {savingsPercent >= 5 && (
              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-blue-700">
                {savingsPercent}% less
              </span>
            )}

            {isSponsored && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                Sponsored
              </span>
            )}

            {isAffiliate && !isSponsored && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                Affiliate
              </span>
            )}
          </div>

          {title && (
            <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-slate-950">
              {title}
            </h3>
          )}

          {subtitle && (
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{subtitle}</p>
          )}

          {/* Shipping & Seller Trust Meta */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600" />
              <span className="font-mono tabular-nums">{sellerTrustScore}%</span>
              <span>Trust</span>
              {sellerName ? ` (${sellerName})` : ''}
            </span>

            {typeof rating === 'number' && (
              <>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span className="font-mono tabular-nums">{rating.toFixed(1)}</span>
                </span>
              </>
            )}

            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>

            <span className="inline-flex items-center gap-1">
              <Truck className="h-3 w-3 shrink-0 text-slate-400" />
              <span>{deliveryEstimate}</span>
            </span>
          </div>
        </div>

        {/* Right: Total Price */}
        <div className="shrink-0 text-right">
          <span className="block font-mono text-base font-bold tabular-nums text-slate-950">
            {formatUSD(totalPrice)}
          </span>
          <span className="block text-[10px] font-medium text-slate-500">
            {shippingCost === 0 ? 'Free shipping' : `+${formatUSD(shippingCost)} shipping`}
          </span>
        </div>
      </div>

      {/* Compact Actions */}
      <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
        {onSaveToBag && (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={onSaveToBag}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${
              inBag
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {inBag ? <Check className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
            <span>{inBag ? 'Saved' : 'Add to Bag'}</span>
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
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-all active:scale-95 ${
            isOutOfStock
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : isBestPrice
              ? 'bg-slate-950 text-white hover:bg-blue-600'
              : 'border border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300 hover:bg-slate-100'
          }`}
        >
          <span>{isOutOfStock ? 'Unavailable' : 'Go to Store'}</span>
          {!isOutOfStock && <ExternalLink className="h-3 w-3" />}
        </a>
      </div>
    </article>
  );
};
