import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ShoppingBag,
  Trash2,
  ExternalLink,
  Play,
  Truck,
  ScanLine,
  Clock,
  Bell,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import {
  canonicalizeProductTitle,
  formatDeliveryEstimateTR,
  formatStockStatusTR,
  formatUpdatedTimestamp,
  formatUSD,
} from '../../utils/pricing';
import { MediaImage } from './MediaImage';
import { AnimatedPrice } from './AnimatedPrice';

export const BagView: React.FC = () => {
  const { state, removeFromBag, setActiveTab, setActiveVideo, openWaitlistModal } = useComflu();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveTab('reels');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setActiveTab]);

  if (typeof document === 'undefined') return null;

  const estimatedTotalUSD = state.bag.reduce(
    (sum, item) => sum + (Number(item.price) || 0) + (Number(item.shippingCost) || 0),
    0
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kaydedilenler"
      className="animate-fade-in fixed inset-0 z-[9999] flex items-end justify-center sm:items-center sm:p-4"
    >
      {/* Clean translucent backdrop without backdrop-filter over active video */}
      <div
        onClick={() => setActiveTab('reels')}
        className="fixed inset-0 bg-black/65"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring relative z-10 flex h-[88dvh] max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] border border-black/[0.08] bg-white pb-[env(safe-area-inset-bottom)] text-[#0B0B0F] shadow-[0_28px_80px_rgba(15,23,42,0.22)] transition-colors duration-250 dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_28px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]"
      >
        {/* Clean Balanced Header — no stray grab-handle or overlapping dividers */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-black/[0.07] bg-white px-5 py-4 dark:border-white/[0.08] dark:bg-[#111216] sm:px-7">
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold tracking-[-0.03em] text-[#0B0B0F] dark:text-white">
              Kaydedilenler
            </h1>
            <p className="text-xs text-[#52525B] dark:text-[#9CA3AF]">
              Kaydettiğin ürün eşleşmeleri ve tahmini toplam fiyat (USD)
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3.5">
            {state.bag.length > 0 ? (
              <div className="text-right">
                <span className="block text-[11px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
                  Tahmini Toplam ({state.bag.length} ürün)
                </span>
                <AnimatedPrice
                  value={estimatedTotalUSD}
                  className="font-mono text-base font-bold text-[#059669] dark:text-emerald-400"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openWaitlistModal('Fiyat Düşüş Alarmı')}
                className="ease-comflu hidden touch-manipulation items-center gap-1.5 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-xs font-semibold text-[#0B0B0F] transition-all hover:bg-black/[0.06] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/85 dark:hover:bg-white/[0.09] sm:inline-flex"
              >
                <Bell className="h-3.5 w-3.5 text-[#059669] dark:text-emerald-400" />
                <span>Fiyat Alarmı</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('reels')}
              aria-label="Kaydedilenleri kapat"
              className="ease-comflu flex h-10 w-10 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.04] text-[#52525B] transition-all hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/75 dark:hover:bg-white/[0.12] dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Bag Items Grid */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-8 sm:px-7">
          {state.bag.length === 0 ? (
            <div className="animate-fade-in flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/50">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-base font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
                Kaydedilen ürün yok
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                Reels akışından ürün kaydet veya Görsel Tarama ile fotoğraf çekerek ABD mağazaları
                arası en iyi USD fiyatları karşılaştır.
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className="btn-sheen ease-comflu flex h-11 items-center gap-2 rounded-2xl bg-[#2563EB] px-5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.35)] transition-all hover:bg-[#3B82F6] active:scale-[0.96]"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>Görsel Tara</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="ease-comflu flex h-11 items-center gap-2 rounded-2xl border border-black/[0.1] bg-[#F5F5F7] px-5 text-xs font-semibold text-[#0B0B0F] transition-all hover:bg-black/[0.06] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/90 dark:hover:bg-white/[0.1]"
                >
                  <span>Keşfet</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {state.bag.map((item, idx) => {
                  const stockStatusRaw = item.stockStatus || 'In Stock';
                  const stockLabel = formatStockStatusTR(stockStatusRaw);
                  const trustScore = item.sellerTrustScore || 95;
                  const cleanTitle = canonicalizeProductTitle(item.productName);
                  const cleanVariant = item.variant
                    ? item.variant.replace(/^Featured on\s+/i, 'Videoda: ')
                    : undefined;
                  const itemTotalUSD =
                    (Number(item.price) || 0) + (Number(item.shippingCost) || 0);
                  const staggerClass =
                    idx === 0
                      ? 'stagger-1'
                      : idx === 1
                      ? 'stagger-2'
                      : idx === 2
                      ? 'stagger-3'
                      : idx === 3
                      ? 'stagger-4'
                      : 'stagger-5';

                  return (
                    <div
                      key={item.id}
                      className={`animate-card-enter ${staggerClass} ease-comflu flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-[#F8F9FB] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-black/15 dark:border-white/[0.08] dark:bg-[#16181E] dark:hover:border-white/[0.16]`}
                    >
                      <div className="flex gap-3.5">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/[0.08] bg-black dark:border-white/[0.09] dark:bg-[#0B0C0F]">
                          <MediaImage
                            src={item.imageUrl}
                            alt={cleanTitle}
                            focalPoint={item.focalPoint}
                            scale={1.3}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                              <span className="truncate text-[11px] font-bold text-[#0B0B0F] dark:text-white">
                                {item.store}
                              </span>
                              <span
                                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                                  stockStatusRaw === 'Low Stock'
                                    ? 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300'
                                    : stockStatusRaw === 'Out of Stock'
                                    ? 'border-black/10 bg-black/5 text-[#71717A] dark:border-white/10 dark:bg-white/5 dark:text-white/50'
                                    : 'border-[#059669]/25 bg-[#059669]/12 text-[#059669] dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300'
                                }`}
                              >
                                {stockLabel}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromBag(item.id)}
                              aria-label="Ürünü kaldır"
                              className="ease-comflu -mr-1.5 -mt-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] transition-colors hover:bg-rose-500/12 hover:text-rose-600 active:scale-[0.94] dark:text-white/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-[#0B0B0F] dark:text-white">
                            {cleanTitle}
                          </h3>
                          {cleanVariant && (
                            <p className="mt-0.5 truncate text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                              {cleanVariant}
                            </p>
                          )}

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-mono font-bold tabular-nums text-[#0B0B0F] dark:text-white">
                              {formatUSD(itemTotalUSD)}
                            </span>
                            <span className="text-black/20 dark:text-white/20" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#059669] dark:text-emerald-400">
                              <ShieldCheck className="h-3 w-3 shrink-0" />
                              %{trustScore} Güven
                            </span>
                            <span className="text-black/20 dark:text-white/20" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 truncate text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                              <Truck className="h-3 w-3 shrink-0" />
                              {formatDeliveryEstimateTR(item.deliveryEstimate)}
                            </span>
                          </div>

                          <p className="mt-1 flex items-center gap-1 text-[10px] text-[#71717A] dark:text-white/45">
                            <Clock className="h-2.5 w-2.5 shrink-0" />
                            <span>
                              Güncellendi:{' '}
                              {formatUpdatedTimestamp(item.priceUpdatedAt || item.addedAt)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-center gap-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.07]">
                        {item.videoId && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveVideo(item.videoId!);
                              setActiveTab('reels');
                            }}
                            className="ease-comflu flex h-10 items-center gap-1.5 rounded-xl border border-black/[0.09] bg-white px-3 text-xs font-semibold text-[#0B0B0F] transition-all hover:bg-black/[0.04] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/85 dark:hover:bg-white/[0.1] dark:hover:text-white"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Video</span>
                          </button>
                        )}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-sheen ease-comflu flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B0B0F] text-xs font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
                        >
                          <span>{item.store} Mağazasına Git</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Transparency Note */}
              <p className="rounded-xl border border-black/[0.07] bg-[#F5F5F7] px-4 py-3 text-center text-[11px] leading-relaxed text-[#52525B] dark:border-white/[0.07] dark:bg-white/[0.02] dark:text-[#9CA3AF]">
                Fiyat ve stok bilgileri ABD mağazalarından USD ($) bazında bilgilendirme amaçlı
                sunulur. Comflu doğrudan satış yapmaz ve kullanıcıları doğrulanmış mağazalara
                yönlendirir.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
