import React from 'react';
import { ScanLine } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

export const TopHeader: React.FC = () => {
  const { state, bagCount, setActiveTab, setAboutModalOpen, openWaitlistModal } = useComflu();

  return (
    <header className="relative z-30 shrink-0 border-b border-slate-100 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Left: Brand Identity */}
        <button
          type="button"
          onClick={() => setActiveTab('reels')}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85 active:scale-[0.98]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-950 text-white shadow-sm">
            <ScanLine className="h-4 w-4" />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-[var(--font-display)] text-base font-bold tracking-tight text-slate-950">
              Comflu
            </span>
            <span className="hidden text-[11px] font-medium text-slate-400 lg:inline">
              Find What You See
            </span>
          </div>
        </button>

        {/* Center: Primary Navigation (Desktop) */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          <button
            type="button"
            onClick={() => setActiveTab('reels')}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all ${
              state.activeTab === 'reels'
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            Feed
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all ${
              state.activeTab === 'camera'
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            Scan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('post')}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all ${
              state.activeTab === 'post'
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            Creator Studio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bag')}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all ${
              state.activeTab === 'bag'
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <span>Saved Bag</span>
            {bagCount > 0 && (
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  state.activeTab === 'bag'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-800'
                }`}
              >
                {bagCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all ${
              state.aboutModalOpen
                ? 'bg-slate-100 text-slate-950'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            About
          </button>
        </nav>

        {/* Right: Single Primary Action (+ Mobile About button) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            className="flex min-h-[44px] items-center rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 md:hidden"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => openWaitlistModal('Early Access Waitlist')}
            className="flex min-h-[44px] items-center rounded-xl bg-slate-950 px-3.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-95 sm:min-h-[40px] sm:px-4 sm:text-[13px]"
          >
            Join Waitlist
          </button>
        </div>
      </div>
    </header>
  );
};
