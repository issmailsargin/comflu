import React from 'react';
import { ShoppingBag, Trash2, ExternalLink, Play, Truck, ScanLine } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { formatUSD } from '../../utils/pricing';
import { MediaImage } from './MediaImage';

export const BagView: React.FC = () => {
  const { state, removeFromBag, setActiveTab, setActiveVideo } = useComflu();

  const estimatedTotal = state.bag.reduce(
    (sum, item) => sum + item.price + item.shippingCost,
    0
  );

  return (
    <div className="flex h-full w-full justify-center overflow-hidden bg-[#09090B]">
      <div className="flex h-full w-full max-w-3xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-8">
          <div>
            <h1 className="font-display text-lg font-semibold tracking-tight text-zinc-50">
              Shopping Bag
            </h1>
            <p className="text-xs text-zinc-400">
              Saved finds with direct links to verified retailers
            </p>
          </div>
          {state.bag.length > 0 && (
            <div className="text-right">
              <span className="block text-[11px] text-zinc-500">
                {state.bag.length} {state.bag.length === 1 ? 'item' : 'items'}
              </span>
              <span className="font-mono text-base font-bold tabular-nums text-amber-300">
                {formatUSD(estimatedTotal)}
              </span>
            </div>
          )}
        </div>

        {/* Bag Items */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8">
          {state.bag.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.1] bg-zinc-900/80 text-zinc-400">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-base font-semibold text-zinc-100">
                Your shopping bag is empty
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-zinc-400">
                Save products from Reels or scan anything around you with the camera to compare cheapest retailers and open store links anytime.
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className="flex h-11 items-center gap-2 rounded-2xl bg-cyan-400 px-5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-300 active:scale-95"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>Scan Item</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="flex h-11 items-center gap-2 rounded-2xl border border-white/[0.12] bg-white/[0.04] px-5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.09]"
                >
                  <span>Browse Reels</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {state.bag.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-zinc-900/45 p-4 transition-colors hover:border-white/[0.14]"
                >
                  <div className="flex gap-3.5">
                    <div className="h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-950">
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
                        <span className="truncate text-[11px] font-medium text-zinc-400">
                          {item.brand} · {item.store}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromBag(item.id)}
                          aria-label="Remove item"
                          className="flex h-8 w-8 -mr-1.5 -mt-1.5 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-zinc-100">
                        {item.productName}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                        <span className="font-mono font-bold tabular-nums text-zinc-50">
                          {formatUSD(item.price + item.shippingCost)}
                        </span>
                        <span className="text-zinc-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 truncate text-[11px] text-zinc-400">
                          <Truck className="h-3 w-3 shrink-0" />
                          {item.deliveryEstimate}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-white/[0.06] pt-3">
                    {item.videoId && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVideo(item.videoId!);
                          setActiveTab('reels');
                        }}
                        className="flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.1] px-3 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Reel</span>
                      </button>
                    )}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-cyan-400 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-300 active:scale-[0.99]"
                    >
                      <span>Buy on {item.store}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
