import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Clapperboard,
  Compass,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  ScanLine,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { CategoryFilter } from '../../types/commerce';

interface DesktopSidebarProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  onOpenDocument: (doc: 'privacy' | 'terms') => void;
}

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

const ACCORDION_CATEGORIES: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'All', label: 'Tümü' },
  { id: 'Tech', label: 'Teknoloji' },
  { id: 'Fashion', label: 'Moda' },
  { id: 'Gadgets', label: 'Ev & Yaşam' },
  { id: 'Beauty', label: 'Güzellik' },
];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  expanded,
  onToggleExpanded,
  onOpenDocument,
}) => {
  const {
    state,
    bagCount,
    isSyncingFeed,
    syncFeed,
    setActiveCategory,
    setActiveTab,
    setHowToUseOpen,
    setProfileOpen,
    setWelcomeOpen,
  } = useComflu();

  const [discoverOpen, setDiscoverOpen] = useState(true);

  const isFeedActive =
    state.activeTab === 'reels' && !state.howToUseOpen && !state.profileOpen;

  return (
    <motion.aside
      aria-label="Yan navigasyon"
      animate={{ width: expanded ? 252 : 76 }}
      transition={{ duration: 0.32, ease: SILKY_EASE }}
      className="fixed bottom-4 left-4 top-4 z-40 hidden flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0F1014]/85 p-3 text-white shadow-[0_24px_64px_rgba(0,0,0,0.65)] backdrop-blur-xl md:flex"
    >
      {/* Top: Brand + Toggle */}
      <div className="space-y-3">
        <div
          className={`flex items-center ${
            expanded ? 'justify-between px-1.5' : 'flex-col gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('reels')}
            className="flex items-center gap-2.5 text-left transition-transform ease-comflu active:scale-[0.96]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-[#161820] text-white shadow-[0_0_24px_rgba(37,99,235,0.28)]">
              <ScanLine className="h-[18px] w-[18px] text-[#3B82F6]" />
            </span>
            {expanded && (
              <div className="min-w-0">
                <span className="block font-display text-base font-bold tracking-[-0.03em] text-white">
                  Comflu
                </span>
                <span className="block truncate text-[10px] font-medium text-[#9CA3AF]">
                  Videoda gör, yakala
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleExpanded}
            aria-label={expanded ? 'Kenar çubuğunu daralt' : 'Kenar çubuğunu genişlet'}
            title={expanded ? 'Daralt' : 'Genişlet'}
            className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-[#9CA3AF] transition-all ease-comflu hover:border-white/20 hover:text-white active:scale-[0.96]"
          >
            {expanded ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Stack */}
        <nav className="space-y-1.5 pt-2">
          {/* Keşfet + Animated Accordion */}
          <div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('reels');
                if (expanded) {
                  setDiscoverOpen((prev) => !prev);
                }
              }}
              title="Keşfet"
              className={`group flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
                expanded ? 'justify-between' : 'justify-center'
              } ${
                isFeedActive
                  ? 'border border-blue-500/35 bg-[#2563EB]/20 text-white shadow-[0_0_20px_rgba(37,99,235,0.22)]'
                  : 'border border-transparent text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Compass
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isFeedActive ? 'text-[#3B82F6]' : ''
                  }`}
                />
                {expanded && <span>Keşfet</span>}
              </span>
              {expanded && (
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#9CA3AF] transition-transform duration-300 ease-comflu ${
                    discoverOpen ? 'rotate-180' : ''
                  }`}
                />
              )}
            </button>

            <AnimatePresence initial={false}>
              {expanded && discoverOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.26, ease: SILKY_EASE }}
                  className="overflow-hidden"
                >
                  <div className="mt-1 space-y-0.5 pl-4 pr-1 pt-0.5">
                    {ACCORDION_CATEGORIES.map((cat) => {
                      const selected = isFeedActive && state.activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setActiveTab('reels');
                            setActiveCategory(cat.id);
                          }}
                          className={`flex h-9 w-full items-center justify-between rounded-xl px-3 text-xs font-medium transition-all duration-200 ease-comflu active:scale-[0.97] ${
                            selected
                              ? 'bg-white/[0.09] font-semibold text-white'
                              : 'text-[#9CA3AF] hover:bg-white/[0.04] hover:text-white'
                          }`}
                        >
                          <span>{cat.label}</span>
                          {selected && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6] shadow-[0_0_8px_#3B82F6]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Tara (Visual Scan) */}
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            title="Görsel Tara"
            className={`flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'gap-3' : 'justify-center'
            } ${
              state.activeTab === 'camera'
                ? 'border border-blue-500/35 bg-[#2563EB]/20 text-white'
                : 'border border-transparent text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <ScanLine
              className={`h-[18px] w-[18px] shrink-0 ${
                state.activeTab === 'camera' ? 'text-[#3B82F6]' : ''
              }`}
            />
            {expanded && <span>Tara</span>}
          </button>

          {/* Kaydedilenler */}
          <button
            type="button"
            onClick={() => setActiveTab('bag')}
            title="Kaydedilenler"
            className={`relative flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'justify-between' : 'justify-center'
            } ${
              state.activeTab === 'bag'
                ? 'border border-blue-500/35 bg-[#2563EB]/20 text-white'
                : 'border border-transparent text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-3">
              <ShoppingBag
                className={`h-[18px] w-[18px] shrink-0 ${
                  state.activeTab === 'bag' ? 'text-[#10B981]' : ''
                }`}
              />
              {expanded && <span>Kaydedilenler</span>}
            </span>
            {bagCount > 0 && (
              <span
                className={`flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 font-mono text-[10px] font-bold tabular-nums text-white ${
                  expanded ? '' : 'absolute right-2 top-1.5 h-4 min-w-[16px] px-1 text-[9px]'
                }`}
              >
                {bagCount}
              </span>
            )}
          </button>

          {/* Nasıl Kullanılır */}
          <button
            type="button"
            onClick={() => setHowToUseOpen(true)}
            title="Nasıl Kullanılır?"
            className={`flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'gap-3' : 'justify-center'
            } ${
              state.howToUseOpen
                ? 'border border-blue-500/35 bg-[#2563EB]/20 text-white'
                : 'border border-transparent text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" />
            {expanded && <span>Nasıl Kullanılır</span>}
          </button>

          {/* Creator Studio */}
          <button
            type="button"
            onClick={() => setActiveTab('post')}
            title="Creator Studio"
            className={`flex h-11 w-full touch-manipulation items-center rounded-2xl px-3 text-xs font-semibold transition-all duration-200 ease-comflu active:scale-[0.96] ${
              expanded ? 'gap-3' : 'justify-center'
            } ${
              state.activeTab === 'post'
                ? 'border border-blue-500/35 bg-[#2563EB]/20 text-white'
                : 'border border-transparent text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <Clapperboard className="h-[18px] w-[18px] shrink-0" />
            {expanded && <span>Creator Studio</span>}
          </button>
        </nav>
      </div>

      {/* Bottom: Sync + Profile / Sign-in + Legal */}
      <div className="space-y-2 border-t border-white/[0.08] pt-3">
        <button
          type="button"
          onClick={() => void syncFeed()}
          disabled={isSyncingFeed}
          title="Yeni Videoları Eşitle"
          className={`flex h-10 w-full touch-manipulation items-center rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 text-xs font-semibold text-[#9CA3AF] transition-all ease-comflu hover:border-white/20 hover:text-white active:scale-[0.96] disabled:opacity-50 ${
            expanded ? 'gap-2.5' : 'justify-center'
          }`}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 text-[#3B82F6] ${
              isSyncingFeed ? 'animate-spin' : ''
            }`}
          />
          {expanded && (
            <span className="truncate">
              {isSyncingFeed ? 'Eşitleniyor...' : 'Akışı Yenile'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            state.userProfile.provider === 'guest'
              ? setWelcomeOpen(true)
              : setProfileOpen(true)
          }
          onContextMenu={(e) => {
            e.preventDefault();
            setProfileOpen(true);
          }}
          title="Profil / Giriş"
          className={`flex h-12 w-full touch-manipulation items-center rounded-2xl border border-white/[0.09] bg-[#161820] px-2.5 text-left transition-all ease-comflu hover:border-white/20 active:scale-[0.96] ${
            expanded ? 'gap-2.5' : 'justify-center'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-white">
            <User className="h-4 w-4" />
          </span>
          {expanded && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {state.userProfile.name}
              </p>
              <p className="truncate text-[10px] text-[#9CA3AF]">
                {state.userProfile.provider === 'guest'
                  ? 'Giriş Yap / Hesap'
                  : 'Profil & Ayarlar'}
              </p>
            </div>
          )}
        </button>

        {expanded && (
          <div className="flex items-center justify-between px-1.5 pt-1 text-[10px] text-[#9CA3AF]/75">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="hover:text-white"
            >
              Ayarlar
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenDocument('privacy')}
                className="hover:text-white"
              >
                Gizlilik
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenDocument('terms')}
                className="hover:text-white"
              >
                Koşullar
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
};
