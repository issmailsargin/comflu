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
import { formatUpdatedTimestamp } from '../../utils/pricing';
import { formatRegionalPrice } from '../../utils/regionPricing';
import { MediaImage } from './MediaImage';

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

  const estimatedTotal = state.bag.reduce(
    (sum, item) => sum + item.price + item.shippingCost,
    0
  );
  const bagCurrency = state.bag[0]?.currency || (state.region === 'TR' ? 'TRY' : 'USD');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kaydedilenler"
      className="animate-fade-in fixed inset-0 z-[9999] flex items-end justify-center sm:items-center sm:p-4"
    >
      <div
        onClick={() => setActiveTab('reels')}
        className="fixed inset-0 bg-black/65"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-rise relative z-10 flex h-[88dvh] max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] border border-white/[0.1] bg-[#111216] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_28px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]"
      >
        {/* Mobile grab handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111216] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold tracking-[-0.03em] text-white">
              Kaydedilenler
            </h1>
            <p className="text-xs text-[#9CA3AF]">
              Kaydettiğin ürün eşleşmeleri ve tahmini toplam fiyat
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {state.bag.length > 0 ? (
              <div className="text-right">
                <span className="block text-[11px] font-medium text-[#9CA3AF]">
                  Tahmini Toplam ({state.bag.length} ürün)
                </span>
                <span className="font-mono text-base font-bold tabular-nums text-emerald-400">
                  {formatRegionalPrice(estimatedTotal, bagCurrency)}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openWaitlistModal('Price-Drop Alerts')}
                className="ease-comflu hidden touch-manipulation items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/85 transition-all hover:bg-white/[0.09] active:scale-[0.96] sm:inline-flex"
              >
                <Bell className="h-3.5 w-3.5 text-emerald-400" />
                <span>Fiyat Alarmı</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('reels')}
              aria-label="Kaydedilenleri kapat"
              className="ease-comflu flex h-10 w-10 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.05] text-white/75 transition-all hover:bg-white/[0.12] hover:text-white active:scale-[0.96]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Bag Items */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
          {state.bag.length === 0 ? (
            <div className="animate-fade-in flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.1] bg-white/[0.04] text-white/50">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-base font-bold tracking-[-0.02em] text-white">
                Kaydedilen ürün yok
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#9CA3AF]">
                Reels akışından ürün kaydet veya Görsel Tarama ile fotoğraf çekerek mağazalar arası
                en iyi fiyatları karşılaştır.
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
                  className="ease-comflu flex h-11 items-center gap-2 rounded-2xl border border-white/[0.1] bg-white/[0.05] px-5 text-xs font-semibold text-white/90 transition-all hover:bg-white/[0.1] active:scale-[0.96]"
                >
                  <span>Keşfet</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {state.bag.map((item, idx) => {
                  const stockBadge = item.stockStatus || 'In Stock';
                  const trustScore = item.sellerTrustScore || 95;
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
                      key={item.id}
                      className={`animate-card-enter ${staggerClass} ease-comflu flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#16181E] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.16]`}
                    >
                      <div className="flex gap-3.5">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/[0.09] bg-[#0B0C0F]">
                          <MediaImage
                            src={item.imageUrl}
                            alt={item.productName}
                            focalPoint={item.focalPoint}
                            scale={1.3}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                              <span className="truncate text-[11px] font-bold text-white">
                                {item.store}
                              </span>
                              <span
                                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                                  stockBadge === 'Low Stock'
                                    ? 'border-amber-500/25 bg-amber-500/15 text-amber-300'
                                    : stockBadge === 'Out of Stock'
                                    ? 'border-white/10 bg-white/5 text-white/50'
                                    : 'border-emerald-500/25 bg-emerald-500/15 text-emerald-300'
                                }`}
                              >
                                {stockBadge}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromBag(item.id)}
                              aria-label="Ürünü kaldır"
                              className="ease-comflu -mr-1.5 -mt-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-rose-500/15 hover:text-rose-400 active:scale-[0.94]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-white">
                            {item.productName}
                          </h3>
                          {item.variant && (
                            <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
                              {item.variant}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-mono font-bold tabular-nums text-white">
                              {formatRegionalPrice(
                                item.price + item.shippingCost,
                                item.currency || bagCurrency
                              )}
                            </span>
                            <span className="text-white/20" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                              <ShieldCheck className="h-3 w-3 shrink-0" />
                              {trustScore}% Güven
                            </span>
                            <span className="text-white/20" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 truncate text-[11px] text-[#9CA3AF]">
                              <Truck className="h-3 w-3 shrink-0" />
                              {item.deliveryEstimate}
                            </span>
                          </div>
                          <p className="mt-1 flex items-center gap-1 text-[10px] text-white/40">
                            <Clock className="h-2.5 w-2.5 shrink-0" />
                            <span>
                              Güncellendi: {formatUpdatedTimestamp(item.priceUpdatedAt || item.addedAt)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-center gap-2 border-t border-white/[0.07] pt-3">
                        {item.videoId && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveVideo(item.videoId!);
                              setActiveTab('reels');
                            }}
                            className="ease-comflu flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 text-xs font-semibold text-white/85 transition-all hover:bg-white/[0.1] hover:text-white active:scale-[0.96]"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Video</span>
                          </button>
                        )}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-sheen ease-comflu flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-white text-xs font-semibold text-[#070709] transition-all hover:bg-[#3B82F6] hover:text-white active:scale-[0.96]"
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
              <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-center text-[11px] leading-relaxed text-[#9CA3AF]">
                Fiyat ve stok bilgileri bilgilendirme amaçlıdır. Comflu doğrudan ürün satışı yapmaz
                ve kullanıcıları doğrulanmış üçüncü taraf mağazalara yönlendirir.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
