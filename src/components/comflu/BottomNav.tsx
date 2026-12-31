import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Compass,
  HelpCircle,
  ScanLine,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useLocale } from '../../context/LocaleContext';

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

type MobileDockKey = 'reels' | 'camera' | 'bag' | 'howto' | 'early';

export const BottomNav: React.FC = () => {
  const {
    state,
    bagCount,
    setActiveTab,
    setHowToUseOpen,
    openWaitlistModal,
    closeWaitlistModal,
  } = useComflu();
  const { t } = useLocale();

  const activeKey: MobileDockKey = state.waitlistModal.open
    ? 'early'
    : state.howToUseOpen
    ? 'howto'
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
      label: t('navDiscover'),
      icon: <Compass className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        setHowToUseOpen(false);
        closeWaitlistModal();
        setActiveTab('reels');
      },
    },
    {
      key: 'camera',
      label: t('navScan'),
      icon: <ScanLine className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        setHowToUseOpen(false);
        closeWaitlistModal();
        setActiveTab('camera');
      },
    },
    {
      key: 'bag',
      label: t('navSaved'),
      icon: <ShoppingBag className="h-[18px] w-[18px] shrink-0" />,
      badge: bagCount,
      onSelect: () => {
        setHowToUseOpen(false);
        closeWaitlistModal();
        setActiveTab('bag');
      },
    },
    {
      key: 'howto',
      label: t('navHowShort'),
      icon: <HelpCircle className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        closeWaitlistModal();
        setHowToUseOpen(true);
      },
    },
    {
      key: 'early',
      label: t('navEarlyAccess'),
      icon: <Sparkles className="h-[18px] w-[18px] shrink-0" />,
      onSelect: () => {
        setHowToUseOpen(false);
        openWaitlistModal(t('navEarlyAccess'));
      },
    },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 md:hidden">
      <nav
        aria-label="Mobil navigasyon"
        className="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-black/[0.08] bg-white/88 p-1.5 shadow-[0_14px_38px_rgba(15,23,42,0.16)] backdrop-blur-xl transition-colors duration-250 dark:border-white/12 dark:bg-[#141418]/80 dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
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
                active
                  ? 'text-[#0B0B0F] dark:text-white'
                  : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="comflu-mobile-glass-lens"
                  transition={{ duration: 0.34, ease: SILKY_EASE }}
                  className="absolute inset-0 rounded-full border border-[#2563EB]/25 bg-gradient-to-b from-[#2563EB]/14 via-[#2563EB]/10 to-[#2563EB]/5 shadow-[0_4px_16px_rgba(37,99,235,0.16)] dark:border-white/18 dark:from-white/[0.16] dark:via-[#2563EB]/25 dark:to-white/[0.06] dark:shadow-[0_0_24px_rgba(37,99,235,0.35),inset_0_1px_0_rgba(255,255,255,0.25)]"
                />
              )}

              <span className="relative z-10 flex items-center gap-1.5">
                <span
                  className={`relative flex items-center justify-center ${
                    active && (item.key === 'camera' || item.key === 'early')
                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                      : ''
                  }`}
                >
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
                      className="overflow-hidden whitespace-nowrap text-[11px] font-semibold tracking-tight text-[#0B0B0F] dark:text-white"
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
