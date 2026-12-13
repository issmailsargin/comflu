import React from 'react';
import {
  X,
  Play,
  ScanLine,
  Scale,
  ArrowRight,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const ComfluIntroModal: React.FC = () => {
  const { state, setIntroModalOpen, setActiveTab } = useComflu();

  if (!state.introModalOpen) return null;

  const handleClose = () => {
    setIntroModalOpen(false, true);
  };

  return (
    <div className="animate-fade-in fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={handleClose} />

      <div className="animate-card-enter relative z-10 flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.22)]">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950 font-display text-base font-bold text-white shadow-sm">
              C
            </span>
            <div>
              <h2 className="font-display text-base font-bold tracking-tight text-slate-950">
                How Comflu Works
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Shop the Video, Pay the Lowest
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close guide"
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <p className="text-sm leading-relaxed text-slate-700">
            <strong className="font-semibold text-slate-950">Comflu</strong> pairs short-form
            product discovery with real-time AI price intelligence so you verify real value and buy
            at the lowest price instantly.
          </p>

          <div className="space-y-2.5">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white">
                <Play className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-950">1. Discover or AI Scan</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Scroll shoppable vertical reels or snap/upload any physical item in AI Scan.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ScanLine className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-950">2. Verify Value &amp; Trust</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Review Quality, Value, Satisfaction, Trend scores and 30-day USD price history.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Scale className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-950">3. Buy at the Lowest Price</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                  Jump directly to Amazon, Best Buy, Sephora, Nike, Apple Store, or Google Shopping.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 border-t border-slate-100 bg-[#F8FAFC] px-6 py-4">
          <button
            type="button"
            onClick={() => {
              setIntroModalOpen(false, true);
              setActiveTab('camera');
            }}
            className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-95"
          >
            <ScanLine className="h-3.5 w-3.5 text-blue-600" />
            <span>AI Scan</span>
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-slate-950 px-5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-600 active:scale-95"
          >
            <span>Start Exploring</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
