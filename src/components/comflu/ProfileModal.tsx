import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Clapperboard,
  Globe,
  HelpCircle,
  Info,
  LogIn,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

interface ProfileModalProps {
  onOpenDocument: (doc: 'privacy' | 'terms') => void;
}

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

export const ProfileModal: React.FC<ProfileModalProps> = ({ onOpenDocument }) => {
  const {
    state,
    bagCount,
    setRegion,
    setProfileOpen,
    setWelcomeOpen,
    setHowToUseOpen,
    setActiveTab,
    setAboutModalOpen,
    openWaitlistModal,
  } = useComflu();

  useEffect(() => {
    if (!state.profileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.profileOpen, setProfileOpen]);

  if (typeof document === 'undefined') return null;

  const isTR = state.region === 'TR';
  const providerLabel =
    state.userProfile.provider === 'apple'
      ? 'Apple Hesabı'
      : state.userProfile.provider === 'google'
      ? 'Google Hesabı'
      : state.userProfile.provider === 'email'
      ? state.userProfile.email || 'E-posta Hesabı'
      : 'Misafir Modu';

  return createPortal(
    <AnimatePresence>
      {state.profileOpen && (
        <motion.div
          key="comflu-profile-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: SILKY_EASE }}
          role="dialog"
          aria-modal="true"
          aria-label="Profil ve Ayarlar"
          className="fixed inset-0 z-[9999] flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setProfileOpen(false)}
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.3, ease: SILKY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-white/[0.09] bg-[#111216] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]"
          >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-gradient-to-br from-[#2563EB]/30 to-[#111216] text-white">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    {state.userProfile.name}
                  </h2>
                  <p className="text-xs text-[#9CA3AF]">{providerLabel}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Profili Kapat"
                className="flex h-10 w-10 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-full border border-white/[0.09] bg-white/[0.04] text-[#9CA3AF] transition-colors hover:text-white active:scale-[0.96]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {/* Re-open Welcome / Sign-in Screen */}
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setWelcomeOpen(true);
                }}
                className="btn-sheen flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-[#070709] transition-all ease-comflu hover:bg-zinc-100 active:scale-[0.96]"
              >
                <LogIn className="h-4 w-4" />
                <span>
                  {state.userProfile.provider === 'guest'
                    ? 'Giriş Yap / Hesap Bağla'
                    : 'Hesap Değiştir'}
                </span>
              </button>

              {/* Region Selector Card */}
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 text-[#3B82F6]" />
                  <div>
                    <p className="text-xs font-semibold text-white">Bölge &amp; Para Birimi</p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {isTR ? 'Türkiye mağazaları (₺)' : 'Global mağazalar ($)'}
                    </p>
                  </div>
                </div>
                <div className="inline-flex rounded-xl border border-white/[0.09] bg-[#070709] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setRegion('TR')}
                    className={`rounded-lg px-2.5 py-1 transition-all ${
                      isTR ? 'bg-[#2563EB] text-white' : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    TR ₺
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegion('GLOBAL')}
                    className={`rounded-lg px-2.5 py-1 transition-all ${
                      !isTR ? 'bg-[#2563EB] text-white' : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    GLOBAL $
                  </button>
                </div>
              </div>

              {/* Action List */}
              <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setActiveTab('bag');
                  }}
                  className="flex w-full items-center justify-between border-b border-white/[0.06] px-4 py-3.5 text-left text-xs font-semibold text-white transition-colors hover:bg-white/[0.04] active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="h-4 w-4 text-[#10B981]" />
                    <span>Kaydedilenler</span>
                  </span>
                  <span className="rounded-full bg-white/[0.08] px-2 py-0.5 font-mono text-[11px] tabular-nums text-white">
                    {bagCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setHowToUseOpen(true);
                  }}
                  className="flex w-full items-center justify-between border-b border-white/[0.06] px-4 py-3.5 text-left text-xs font-semibold text-white transition-colors hover:bg-white/[0.04] active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2.5">
                    <HelpCircle className="h-4 w-4 text-[#3B82F6]" />
                    <span>Nasıl Kullanılır?</span>
                  </span>
                  <span className="text-[11px] text-[#9CA3AF]">3 adım</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setActiveTab('post');
                  }}
                  className="flex w-full items-center justify-between border-b border-white/[0.06] px-4 py-3.5 text-left text-xs font-semibold text-white transition-colors hover:bg-white/[0.04] active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2.5">
                    <Clapperboard className="h-4 w-4 text-[#9CA3AF]" />
                    <span>Creator Studio</span>
                  </span>
                  <span className="text-[11px] text-[#9CA3AF]">Video Ekle</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setAboutModalOpen(true);
                  }}
                  className="flex w-full items-center justify-between border-b border-white/[0.06] px-4 py-3.5 text-left text-xs font-semibold text-white transition-colors hover:bg-white/[0.04] active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2.5">
                    <Info className="h-4 w-4 text-[#9CA3AF]" />
                    <span>Comflu Hakkında</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    openWaitlistModal('Early Access');
                  }}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left text-xs font-semibold text-white transition-colors hover:bg-white/[0.04] active:scale-[0.99]"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-[#3B82F6]" />
                    <span>Erken Erişim Listesi</span>
                  </span>
                </button>
              </div>

              {/* Legal Links */}
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Şeffaf Karşılaştırma</span>
                </span>
                <div className="flex items-center gap-2.5 font-semibold text-white/80">
                  <button
                    type="button"
                    onClick={() => onOpenDocument('privacy')}
                    className="hover:text-white hover:underline"
                  >
                    Gizlilik
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenDocument('terms')}
                    className="hover:text-white hover:underline"
                  >
                    Koşullar
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
