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
            ? 'border-[#2563EB]/30 dark:border-[#3B82F6]/35'
            : 'border-black/[0.09] dark:border-white/[0.12]';

        const iconBg =
          toast.tone === 'emerald'
            ? 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
            : toast.tone === 'brand'
            ? 'bg-[#2563EB]/12 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]'
            : 'bg-black/[0.06] text-[#0B0B0F] dark:bg-white/10 dark:text-white';

        return (
          <div
            key={toast.id}
            className={`animate-card-enter pointer-events-auto flex items-center gap-3 rounded-2xl border ${accentBorder} bg-white/95 px-3.5 py-2.5 text-[#0B0B0F] shadow-[0_16px_44px_rgba(0,0,0,0.14)] backdrop-blur-xl dark:bg-[#111216]/94 dark:text-white dark:shadow-[0_16px_48px_rgba(0,0,0,0.65)]`}
          >
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
              {toast.tone === 'brand' ? (
                <Sparkles className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#0B0B0F] dark:text-white">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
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
                className="ease-comflu shrink-0 rounded-lg bg-[#0B0B0F] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Bildirimi kapat"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#52525B]/70 transition-colors hover:bg-black/[0.06] hover:text-[#0B0B0F] dark:text-white/45 dark:hover:bg-white/10 dark:hover:text-white"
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
