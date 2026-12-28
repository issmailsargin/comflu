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
      ? 'border-emerald-500/25 bg-emerald-500/15 text-emerald-300'
      : stockStatus === 'Low Stock'
      ? 'border-amber-500/25 bg-amber-500/15 text-amber-300'
      : 'border-white/10 bg-white/5 text-white/45';

  return (
    <article
      className={`animate-card-enter ${staggerClass} ease-comflu rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${
        isBestPrice && !isOutOfStock
          ? 'border-emerald-500/35 bg-emerald-500/[0.06]'
          : isSimilarMatch
          ? 'border-[#3B82F6]/30 bg-[#2563EB]/[0.07]'
          : 'border-white/[0.08] bg-[#16181E] hover:border-white/[0.16]'
      } ${isOutOfStock ? 'opacity-65' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Store + Badges Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-sm font-bold text-white">{store}</span>

            {isBestPrice && !isOutOfStock && (
              <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-[#070709]">
                En İyi Fiyat
              </span>
            )}

            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${stockBadgeStyles}`}
            >
              {stockStatus}
            </span>

            {savingsPercent >= 5 && (
              <span className="rounded-md border border-[#3B82F6]/25 bg-[#2563EB]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#60A5FA]">
                %{savingsPercent} daha uygun
              </span>
            )}

            {isSponsored && (
              <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                Sponsorlu
              </span>
            )}

            {isAffiliate && !isSponsored && (
              <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                İş Ortağı
              </span>
            )}
          </div>

          {title && (
            <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-white">
              {title}
            </h3>
          )}

          {subtitle && (
            <p className="mt-0.5 text-xs leading-relaxed text-[#9CA3AF]">{subtitle}</p>
          )}

          {/* Shipping & Seller Trust Meta */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1 font-medium text-white/85">
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-400" />
              <span className="font-mono tabular-nums">{sellerTrustScore}%</span>
              <span>Güven</span>
              {sellerName ? ` (${sellerName})` : ''}
            </span>

            {typeof rating === 'number' && (
              <>
                <span className="text-white/20" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-0.5 text-white/80">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span className="font-mono tabular-nums">{rating.toFixed(1)}</span>
                </span>
              </>
            )}

            <span className="text-white/20" aria-hidden="true">
              ·
            </span>

            <span className="inline-flex items-center gap-1">
              <Truck className="h-3 w-3 shrink-0 text-white/40" />
              <span>{deliveryEstimate}</span>
            </span>
          </div>
        </div>

        {/* Right: Total Price */}
        <div className="shrink-0 text-right">
          <span className="block font-mono text-base font-bold tabular-nums text-white">
            {formatUSD(totalPrice)}
          </span>
          <span className="block text-[10px] font-medium text-[#9CA3AF]">
            {shippingCost === 0 ? 'Ücretsiz kargo' : `+${formatUSD(shippingCost)} kargo`}
          </span>
        </div>
      </div>

      {/* Compact Actions */}
      <div className="mt-3 flex items-center justify-end gap-2 border-t border-white/[0.07] pt-2.5">
        {onSaveToBag && (
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={onSaveToBag}
            className={`ease-comflu inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-45 ${
              inBag
                ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                : 'border-white/[0.1] bg-white/[0.04] text-white/85 hover:bg-white/[0.1]'
            }`}
          >
            {inBag ? <Check className="h-3.5 w-3.5" /> : <ShoppingBag className="h-3.5 w-3.5" />}
            <span>{inBag ? 'Kaydedildi' : 'Kaydet'}</span>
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
              ? 'cursor-not-allowed bg-white/5 text-white/35'
              : isBestPrice
              ? 'btn-sheen bg-white text-[#070709] hover:bg-[#3B82F6] hover:text-white'
              : 'border border-white/[0.12] bg-white/[0.06] text-white hover:bg-white/[0.14]'
          }`}
        >
          <span>{isOutOfStock ? 'Stokta Yok' : 'Mağazaya Git'}</span>
          {!isOutOfStock && <ExternalLink className="h-3 w-3" />}
        </a>
      </div>
    </article>
  );
};
