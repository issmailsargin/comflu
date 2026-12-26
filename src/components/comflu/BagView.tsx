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
import { formatUSD, formatUpdatedTimestamp } from '../../utils/pricing';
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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved Bag"
      className="animate-fade-in fixed inset-0 z-[9999] flex items-end justify-center sm:items-center sm:p-4"
    >
      <div
        onClick={() => setActiveTab('reels')}
        className="fixed inset-0 bg-black/55"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-rise relative z-10 flex h-[88dvh] max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F8FAFC] pb-[env(safe-area-inset-bottom)] shadow-[0_24px_70px_rgba(15,23,42,0.28)] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-5 py-4 sm:px-8">
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold tracking-tight text-slate-950">
              Saved Bag
            </h1>
            <p className="text-xs text-slate-500">
              Saved third-party store matches with estimated total
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {state.bag.length > 0 ? (
              <div className="text-right">
                <span className="block text-[11px] font-medium text-slate-500">
                  Est. Total ({state.bag.length} {state.bag.length === 1 ? 'item' : 'items'})
                </span>
                <span className="font-mono text-base font-bold tabular-nums text-emerald-600">
                  {formatUSD(estimatedTotal)}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openWaitlistModal('Price-Drop Alerts')}
                className="hidden touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 sm:inline-flex"
              >
                <Bell className="h-3.5 w-3.5 text-emerald-600" />
                <span>Price Alerts</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('reels')}
              aria-label="Close Saved Bag"
              className="flex h-10 w-10 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Bag Items */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8">
          {state.bag.length === 0 ? (
            <div className="animate-fade-in flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-sm">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-slate-950">
                Your bag is empty
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                Save products from Discover or scan an item with Visual Scan to compare prices
                across global stores.
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className="flex h-11 items-center gap-2 rounded-2xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>Visual Scan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="flex h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-95"
                >
                  <span>Discover</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {state.bag.map((item) => {
                  const stockBadge = item.stockStatus || 'In Stock';
                  const trustScore = item.sellerTrustScore || 95;
                  return (
                    <div
                      key={item.id}
                      className="animate-card-enter flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_6px_20px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)]"
                    >
                      <div className="flex gap-3.5">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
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
                              <span className="truncate text-[11px] font-bold text-slate-950">
                                {item.store}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  stockBadge === 'Low Stock'
                                    ? 'bg-amber-50 text-amber-800'
                                    : stockBadge === 'Out of Stock'
                                    ? 'bg-slate-100 text-slate-600'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {stockBadge}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromBag(item.id)}
                              aria-label="Remove item from bag"
                              className="-mr-1.5 -mt-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-slate-950">
                            {item.productName}
                          </h3>
                          {item.variant && (
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {item.variant}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-mono font-bold tabular-nums text-slate-950">
                              {formatUSD(item.price + item.shippingCost)}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                              <ShieldCheck className="h-3 w-3 shrink-0" />
                              {trustScore}% Trust
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 truncate text-[11px] text-slate-500">
                              <Truck className="h-3 w-3 shrink-0" />
                              {item.deliveryEstimate}
                            </span>
                          </div>
                          <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                            <Clock className="h-2.5 w-2.5 shrink-0" />
                            <span>
                              Updated: {formatUpdatedTimestamp(item.priceUpdatedAt || item.addedAt)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3">
                        {item.videoId && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveVideo(item.videoId!);
                              setActiveTab('reels');
                            }}
                            className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Clip</span>
                          </button>
                        )}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-950 text-xs font-semibold text-white transition-all hover:bg-blue-600 active:scale-[0.99]"
                        >
                          <span>Visit {item.store}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Transparency Note */}
              <p className="rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-center text-[11px] leading-relaxed text-slate-500">
                Prices and stock information are for informational purposes only. Comflu does not
                sell products directly and redirects users to third-party stores.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
