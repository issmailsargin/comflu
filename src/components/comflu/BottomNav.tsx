import React from 'react';
import { PlaySquare, ScanLine, PlusSquare, ShoppingBag } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { BottomTab } from '../../types/commerce';

export const BottomNav: React.FC = () => {
  const { state, bagCount, setActiveTab } = useComflu();

  const tabs: Array<{
    id: BottomTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    highlight?: boolean;
  }> = [
    {
      id: 'reels',
      label: 'Reels',
      icon: <PlaySquare className="h-[21px] w-[21px]" />,
    },
    {
      id: 'camera',
      label: 'Scan',
      icon: <ScanLine className="h-[21px] w-[21px]" />,
      highlight: true,
    },
    {
      id: 'post',
      label: 'Post',
      icon: <PlusSquare className="h-[21px] w-[21px]" />,
    },
    {
      id: 'bag',
      label: 'Bag',
      icon: <ShoppingBag className="h-[21px] w-[21px]" />,
      badge: bagCount,
    },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="z-40 shrink-0 border-t border-white/[0.08] bg-[#09090B]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid h-[66px] max-w-md grid-cols-4 items-center px-2">
        {tabs.map((tab) => {
          const active = state.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                active ? 'text-zinc-50' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {active && !tab.highlight && (
                <span className="absolute top-0 h-[2px] w-7 rounded-full bg-cyan-400" />
              )}

              <span
                className={`relative flex items-center justify-center rounded-2xl transition-all ${
                  tab.highlight
                    ? active
                      ? 'h-9 w-13 bg-cyan-400 text-zinc-950 shadow-[0_0_24px_rgba(34,211,238,0.4)]'
                      : 'h-9 w-13 border border-cyan-400/35 bg-cyan-500/[0.12] text-cyan-300 hover:border-cyan-400/60'
                    : 'h-7 w-7'
                }`}
              >
                {tab.icon}
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cyan-400 px-1 font-mono text-[10px] font-bold tabular-nums text-zinc-950">
                    {tab.badge}
                  </span>
                )}
              </span>

              <span
                className={`whitespace-nowrap text-[10px] font-medium tracking-tight ${
                  active ? 'text-zinc-100' : 'text-zinc-500'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
