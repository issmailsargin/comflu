import React from 'react';
import { Clapperboard, PlaySquare, ScanLine, ShoppingBag } from 'lucide-react';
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
      label: 'Feed',
      icon: <PlaySquare className="h-[20px] w-[20px]" />,
    },
    {
      id: 'camera',
      label: 'Scan',
      icon: <ScanLine className="h-[20px] w-[20px]" />,
      highlight: true,
    },
    {
      id: 'post',
      label: 'Creator Studio',
      icon: <Clapperboard className="h-[20px] w-[20px]" />,
    },
    {
      id: 'bag',
      label: 'Saved Bag',
      icon: <ShoppingBag className="h-[20px] w-[20px]" />,
      badge: bagCount,
    },
  ];

  return (
    <nav
      aria-label="Bottom navigation"
      className="z-40 shrink-0 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(15,23,42,0.04)] backdrop-blur-xl"
    >
      <div className="mx-auto grid h-[64px] max-w-lg grid-cols-4 items-center px-2">
        {tabs.map((tab) => {
          const active = state.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 transition-all duration-200 active:scale-95 ${
                active ? 'text-slate-950' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              {active && !tab.highlight && (
                <span className="animate-fade-in absolute top-0 h-[2.5px] w-7 rounded-full bg-slate-950" />
              )}

              <span
                className={`relative flex items-center justify-center rounded-2xl transition-all duration-200 ${
                  tab.highlight
                    ? active
                      ? 'h-9 w-12 bg-blue-600 text-white shadow-[0_8px_20px_rgba(37,99,235,0.32)]'
                      : 'h-9 w-12 border border-blue-200/90 bg-blue-50 text-blue-600 hover:border-blue-300 hover:bg-blue-100/80'
                    : 'h-7 w-7'
                }`}
              >
                {tab.icon}
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-slate-950 px-1 font-mono text-[10px] font-bold tabular-nums text-white shadow-sm">
                    {tab.badge}
                  </span>
                )}
              </span>

              <span
                className={`whitespace-nowrap text-[10px] font-semibold tracking-tight transition-colors ${
                  active
                    ? tab.highlight
                      ? 'text-blue-600'
                      : 'text-slate-950'
                    : 'text-slate-500'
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
