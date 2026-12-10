import React from 'react';
import { ShoppingBag, Trash2, ExternalLink, Play, Truck, ScanLine, Clock } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { formatTRY, formatUpdatedTimestamp } from '../../utils/pricing';
import { MediaImage } from './MediaImage';

export const BagView: React.FC = () => {
  const { state, removeFromBag, setActiveTab, setActiveVideo } = useComflu();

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
            <h1 className="font-display text-lg font-bold tracking-tight text-slate-900">
              Alışveriş Sepeti
            </h1>
            <p className="text-xs text-slate-500">
              Kaydettiğiniz ürünlerin doğrulanmış mağaza bağlantıları
            </p>
          </div>
          {state.bag.length > 0 && (
            <div className="text-right">
              <span className="block text-[11px] font-medium text-slate-500">
                {state.bag.length} ürün
              </span>
              <span className="font-mono text-base font-bold tabular-nums text-emerald-600">
                {formatTRY(estimatedTotal)}
              </span>
            </div>
          )}
        </div>

        {/* Bag Items */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8">
          {state.bag.length === 0 ? (
            <div className="animate-fade-in flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-sm">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-slate-900">
                Sepetiniz şu an boş
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                Videolardan beğendiğiniz ürünleri ekleyin veya kamerayla herhangi bir ürünü tarayarak en ucuz mağaza fırsatlarını kaydedin.
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('camera')}
                  className="flex h-11 items-center gap-2 rounded-2xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95"
                >
                  <ScanLine className="h-4 w-4" />
                  <span>Ürün Tara</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  className="flex h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-95"
                >
                  <span>Videoları Keşfet</span>
                </button>
              </div>
            </div>
          ) : (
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
                        <span className="truncate text-[11px] font-semibold text-blue-600">
                          {item.brand} · {item.store}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromBag(item.id)}
                          aria-label="Ürünü sepetten çıkar"
                          className="-mr-1.5 -mt-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-slate-900">
                        {item.productName}
                      </h3>
                      {item.variant && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {item.variant}
                        </p>
                      )}
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                        <span className="font-mono font-bold tabular-nums text-slate-950">
                          {formatTRY(item.price + item.shippingCost)}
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
                          Güncelleme: {formatUpdatedTimestamp(item.priceUpdatedAt || item.addedAt)}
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
                        className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Video</span>
                      </button>
                    )}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 text-xs font-semibold text-white transition-all hover:bg-blue-600 active:scale-[0.99]"
                    >
                      <span>{item.store}’da Satın Al</span>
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
