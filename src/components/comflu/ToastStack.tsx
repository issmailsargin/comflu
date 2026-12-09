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
          toast.tone === 'cyan'
            ? 'border-cyan-400/35'
            : toast.tone === 'amber'
            ? 'border-amber-400/35'
            : 'border-white/[0.12]';

        const iconColor =
          toast.tone === 'amber'
            ? 'text-amber-400'
            : 'text-cyan-400';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border ${accentBorder} bg-zinc-950/92 px-3.5 py-2.5 shadow-2xl backdrop-blur-md`}
          >
            {toast.tone === 'cyan' ? (
              <Sparkles className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            ) : (
              <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-zinc-100">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-zinc-500 transition-colors hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
