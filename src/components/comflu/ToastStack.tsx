import React from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const ToastStack: React.FC = () => {
  const { state, dismissToast } = useComflu();

  if (state.toasts.length === 0 || typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-4 z-[10050] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2"
    >
      {state.toasts.map((toast) => {
        const accentBorder =
          toast.tone === 'emerald'
            ? 'border-emerald-500/30'
            : toast.tone === 'brand'
            ? 'border-[#3B82F6]/35'
            : 'border-white/[0.12]';

        const iconBg =
          toast.tone === 'emerald'
            ? 'bg-emerald-500/15 text-emerald-400'
            : toast.tone === 'brand'
            ? 'bg-[#2563EB]/20 text-[#60A5FA]'
            : 'bg-white/10 text-white';

        return (
          <div
            key={toast.id}
            className={`animate-card-enter pointer-events-auto flex items-center gap-3 rounded-2xl border ${accentBorder} bg-[#111216]/92 px-3.5 py-2.5 text-white shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl`}
          >
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
              {toast.tone === 'brand' ? (
                <Sparkles className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-[11px] text-[#9CA3AF]">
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
                className="ease-comflu shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#070709] transition-colors hover:bg-[#3B82F6] hover:text-white active:scale-[0.96]"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Bildirimi kapat"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body
  );
};
