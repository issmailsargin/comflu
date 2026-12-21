import React from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const ToastStack: React.FC = () => {
  const { state, dismissToast } = useComflu();

  if (state.toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-4 z-[80] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2"
    >
      {state.toasts.map((toast) => {
        const accentBorder =
          toast.tone === 'emerald'
            ? 'border-emerald-200/90'
            : toast.tone === 'brand'
            ? 'border-blue-200/90'
            : 'border-slate-200/90';

        const iconBg =
          toast.tone === 'emerald'
            ? 'bg-emerald-50 text-emerald-600'
            : toast.tone === 'brand'
            ? 'bg-blue-50 text-blue-600'
            : 'bg-slate-100 text-slate-700';

        return (
          <div
            key={toast.id}
            className={`animate-card-enter pointer-events-auto flex items-center gap-3 rounded-2xl border ${accentBorder} bg-white/95 px-3.5 py-2.5 shadow-[0_12px_36px_rgba(15,23,42,0.12)] backdrop-blur-xl`}
          >
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
              {toast.tone === 'brand' ? (
                <Sparkles className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  {toast.description}
                </p>
              )}
            </div>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  dismissToast(toast.id);
                }}
                className="shrink-0 rounded-lg bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-blue-600"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
