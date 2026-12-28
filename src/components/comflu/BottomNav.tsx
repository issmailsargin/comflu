import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Compass,
  HelpCircle,
  ScanLine,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

type MobileDockKey = 'reels' | 'camera' | 'bag' | 'howto' | 'profile';

export const BottomNav: React.FC = () => {
  const {
    state,
    bagCount,
    setActiveTab,
    setHowToUseOpen,
    setProfileOpen,
  } = useComflu();

  const activeKey: MobileDockKey = state.howToUseOpen
    ? 'howto'
    : state.profileOpen
    ? 'profile'
    : state.activeTab === 'camera'
    ? 'camera'
    : state.activeTab === 'bag'
    ? 'bag'
    : 'reels';

  const items: Array<{
    key: MobileDockKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    onSelect: () => void;
  }> = [
    {
      key: 'reels',
      label: 'Keşfet',
      icon: <Compass className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        setHowToUseOpen(false);
        setProfileOpen(false);
        setActiveTab('reels');
      },
    },
    {
      key: 'camera',
      label: 'Tara',
      icon: <ScanLine className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        setHowToUseOpen(false);
        setProfileOpen(false);
        setActiveTab('camera');
      },
    },
    {
      key: 'bag',
      label: 'Kaydedilenler',
      icon: <ShoppingBag className="h-[18px] w-[18px] shrink-0" />,
      badge: bagCount,
      onSelect: () => {
        setHowToUseOpen(false);
        setProfileOpen(false);
        setActiveTab('bag');
      },
    },
    {
      key: 'howto',
      label: 'Nasıl',
      icon: <HelpCircle className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        setProfileOpen(false);
        setHowToUseOpen(true);
      },
    },
    {
      key: 'profile',
      label: 'Profil',
      icon: <User className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        setHowToUseOpen(false);
        setProfileOpen(true);
      },
    },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 md:hidden">
      <nav
        aria-label="Mobil navigasyon"
        className="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-white/12 bg-[#141418]/75 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl"
      >
        {items.map((item) => {
          const active = activeKey === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onSelect}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative flex h-11 min-w-[44px] touch-manipulation items-center justify-center rounded-full px-3 text-xs font-semibold transition-colors duration-200 ease-comflu active:scale-[0.96] ${
                active ? 'text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="comflu-mobile-glass-lens"
                  transition={{ duration: 0.34, ease: SILKY_EASE }}
                  className="absolute inset-0 rounded-full border border-white/18 bg-gradient-to-b from-white/[0.16] via-[#2563EB]/25 to-white/[0.06] shadow-[0_0_24px_rgba(37,99,235,0.35),inset_0_1px_0_rgba(255,255,255,0.25)]"
                />
              )}

              <span className="relative z-10 flex items-center gap-1.5">
                <span className={`relative flex items-center justify-center ${active && item.key === 'camera' ? 'text-[#60A5FA]' : ''}`}>
                  {item.icon}
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 font-mono text-[9px] font-bold tabular-nums text-white shadow-sm">
                      {item.badge}
                    </span>
                  )}
                </span>

                <AnimatePresence initial={false} mode="popLayout">
                  {active && (
                    <motion.span
                      key={`${item.key}-label`}
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.28, ease: SILKY_EASE }}
                      className="overflow-hidden whitespace-nowrap text-[11px] font-semibold tracking-tight text-white"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
