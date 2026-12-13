import React from 'react';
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
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { formatUSD, formatUpdatedTimestamp } from '../../utils/pricing';
import { MediaImage } from './MediaImage';

export const BagView: React.FC = () => {
  const { state, removeFromBag, setActiveTab, setActiveVideo, openWaitlistModal } = useComflu();

  const estimatedTotal = state.bag.reduce(
    (sum, item) => sum + item.price + item.shippingCost,
    0
  );

  return (
    <div className="flex h-full w-full justify-center overflow-hidden bg-[#F8FAFC]">
      <div className="flex h-full w-full max-w-3xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-5 py-4 sm:px-8">
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight text-slate-950">
              Saved Bag
            </h1>
            <p className="text-xs text-slate-500">
              Verified lowest-price retailer links saved across your session
            </p>
          </div>
          {state.bag.length > 0 ? (
            <div className="text-right">
              <span className="block text-[11px] font-medium text-slate-500">
                {state.bag.length} {state.bag.length === 1 ? 'item' : 'items'}
              </span>
              <span className="font-mono text-base font-bold tabular-nums text-emerald-600">
                {formatUSD(estimatedTotal)}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openWaitlistModal('Price-Drop Alerts')}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 sm:inline-flex"
            >
              <Bell className="h-3.5 w-3.5 text-emerald-600" />
              <span>Price Alerts</span>
            </button>
          )}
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
                Save products from any short video or scan an item with AI Scan to track verified
                best-price deals across global retailers.
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className="flex h-11 items-center gap-2 rounded-2xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>AI Scan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="flex h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-95"
                >
                  <span>Discover Reels</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {state.bag.map((item) => (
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
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              <ShieldCheck className="h-2.5 w-2.5" />
                              Best Price
                            </span>
                            <span className="truncate text-[11px] font-semibold text-blue-600">
                              {item.store}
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
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                          <span className="font-mono font-bold tabular-nums text-slate-950">
                            {formatUSD(item.price + item.shippingCost)}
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
                          <span>Reel</span>
                        </button>
                      )}
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-950 text-xs font-semibold text-white transition-all hover:bg-blue-600 active:scale-[0.99]"
                      >
                        <span>Buy on {item.store}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price-Drop Alert Opt-In Banner */}
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-950">Track instant price drops</p>
                    <p className="text-[11px] text-slate-500">
                      Get notified on mobile the moment any saved item hits a new 30-day low.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openWaitlistModal('Mobile Price Alerts')}
                  className="shrink-0 rounded-xl bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-95"
                >
                  Enable Alerts
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
