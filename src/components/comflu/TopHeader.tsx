import React from 'react';
import { Globe, RefreshCw, ScanLine } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { CategoryFilter } from '../../types/commerce';

const MOBILE_CATEGORIES: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'All', label: 'Tümü' },
  { id: 'Tech', label: 'Teknoloji' },
  { id: 'Fashion', label: 'Moda' },
  { id: 'Gadgets', label: 'Ev' },
  { id: 'Beauty', label: 'Güzellik' },
];

export const TopHeader: React.FC = () => {
  const {
    state,
    isSyncingFeed,
    syncFeed,
    setRegion,
    setActiveCategory,
    setActiveTab,
  } = useComflu();

  const isTR = state.region === 'TR';

  return (
    <header className="relative z-30 shrink-0 border-b border-white/[0.08] bg-[#070709]/90 pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-12 items-center justify-between px-4">
        <button
          type="button"
          onClick={() => setActiveTab('reels')}
          className="flex items-center gap-2 text-left transition-transform ease-comflu active:scale-[0.96]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/15 bg-[#111216] text-[#3B82F6]">
            <ScanLine className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-base font-bold tracking-[-0.03em] text-white">
            Comflu
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRegion(isTR ? 'GLOBAL' : 'TR')}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-white/[0.1] bg-[#111216] px-2.5 text-[11px] font-semibold text-white/90 transition-colors active:scale-[0.96]"
          >
            <Globe className="h-3 w-3 text-[#3B82F6]" />
            <span>{isTR ? 'TR ₺' : 'USD $'}</span>
          </button>

          <button
            type="button"
            onClick={() => void syncFeed()}
            disabled={isSyncingFeed}
            aria-label="Akışı Yenile"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-[#111216] text-[#9CA3AF] transition-colors hover:text-white active:scale-[0.96] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncingFeed ? 'animate-spin text-[#3B82F6]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Slim Category Strip for Mobile */}
      {state.activeTab === 'reels' && (
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-3 pb-2">
          {MOBILE_CATEGORIES.map((cat) => {
            const active = state.activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 touch-manipulation rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
                  active
                    ? 'bg-white text-[#070709]'
                    : 'border border-white/[0.08] bg-[#111216] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
