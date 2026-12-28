import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Mail, ScanLine, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

interface WelcomeAuthOverlayProps {
  onOpenDocument: (doc: 'privacy' | 'terms') => void;
}

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

export const WelcomeAuthOverlay: React.FC<WelcomeAuthOverlayProps> = ({
  onOpenDocument,
}) => {
  const { state, completeWelcome, setWelcomeOpen, pushToast } = useComflu();
  const [emailStep, setEmailStep] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    if (!state.welcomeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        completeWelcome({ name: state.userProfile.name || 'Misafir', provider: state.userProfile.provider }, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.welcomeOpen, completeWelcome, state.userProfile]);

  if (typeof document === 'undefined') return null;

  const handleApple = () => {
    completeWelcome({ name: 'Apple Kullanıcısı', provider: 'apple' }, true);
    pushToast('Hoş geldiniz', 'Apple hesabınızla devam edildi.', 'brand');
  };

  const handleGoogle = () => {
    completeWelcome({ name: 'Google Kullanıcısı', provider: 'google' }, true);
    pushToast('Hoş geldiniz', 'Google hesabınızla devam edildi.', 'brand');
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setEmailError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    const displayName = cleaned.split('@')[0] || 'Comflu Üyesi';
    setEmailError(null);
    setEmailStep(false);
    setEmailInput('');
    completeWelcome({ name: displayName, email: cleaned, provider: 'email' }, true);
    pushToast('Giriş yapıldı', `${cleaned} ile devam edildi.`, 'emerald');
  };

  const handleGuest = () => {
    setEmailStep(false);
    completeWelcome({ name: 'Misafir', provider: 'guest' }, true);
  };

  return createPortal(
    <AnimatePresence>
      {state.welcomeOpen && (
        <motion.div
          key="comflu-welcome-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: SILKY_EASE }}
          role="dialog"
          aria-modal="true"
          aria-label="Comflu Hoş Geldiniz"
          className="fixed inset-0 z-[9999] flex flex-col justify-between overflow-hidden bg-[#070709] text-white"
        >
          {/* Minimalist Dark Cosmos + Luminous Curved Horizon Glow (Pure CSS/SVG, zero heavy images) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {/* Ambient Sapphire zenith haze */}
            <div
              className="absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full opacity-55"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(37, 99, 235, 0.34) 0%, rgba(59, 130, 246, 0.12) 45%, rgba(7, 7, 9, 0) 75%)',
              }}
            />

            {/* Starlight micro-field */}
            <svg
              className="absolute inset-x-0 top-0 h-[44dvh] w-full opacity-55"
              viewBox="0 0 800 360"
              preserveAspectRatio="xMidYMin slice"
            >
              <defs>
                <radialGradient id="comfluHorizonGlow" cx="50%" cy="100%" r="72%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                  <stop offset="16%" stopColor="#60A5FA" stopOpacity="0.58" />
                  <stop offset="44%" stopColor="#2563EB" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#070709" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="comfluRimStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0" />
                  <stop offset="22%" stopColor="#60A5FA" stopOpacity="0.6" />
                  <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.98" />
                  <stop offset="78%" stopColor="#60A5FA" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Subtle starlight points */}
              <circle cx="112" cy="48" r="1" fill="#ffffff" opacity="0.55" />
              <circle cx="240" cy="84" r="1.2" fill="#93C5FD" opacity="0.7" />
              <circle cx="388" cy="34" r="1" fill="#ffffff" opacity="0.45" />
              <circle cx="545" cy="68" r="1.3" fill="#ffffff" opacity="0.65" />
              <circle cx="672" cy="44" r="1" fill="#93C5FD" opacity="0.55" />
              <circle cx="174" cy="140" r="0.9" fill="#ffffff" opacity="0.35" />
              <circle cx="618" cy="132" r="1" fill="#ffffff" opacity="0.4" />
              <circle cx="466" cy="104" r="0.8" fill="#60A5FA" opacity="0.5" />

              {/* Soft luminous atmospheric dome */}
              <ellipse
                cx="400"
                cy="315"
                rx="430"
                ry="168"
                fill="url(#comfluHorizonGlow)"
                className="animate-horizon-breathe"
              />

              {/* Crisp curved planetary horizon rim */}
              <path
                d="M -60 315 Q 400 182 860 315"
                fill="none"
                stroke="url(#comfluRimStroke)"
                strokeWidth="2.2"
              />
              {/* Dark foreground planet curvature mask */}
              <path
                d="M -60 316 Q 400 184 860 316 L 860 400 L -60 400 Z"
                fill="#070709"
              />
            </svg>
          </div>

          {/* Top dismiss shortcut */}
          <div className="relative z-10 flex items-center justify-end px-5 pt-[max(1rem,env(safe-area-inset-top))]">
            <button
              type="button"
              onClick={() => setWelcomeOpen(false)}
              aria-label="Kapat"
              className="flex h-10 w-10 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-full border border-white/[0.09] bg-[#111216]/80 text-[#9CA3AF] transition-all ease-comflu hover:border-white/20 hover:text-white active:scale-[0.96]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Center Brand Hero */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.05, ease: SILKY_EASE }}
            className="relative z-10 flex flex-col items-center px-6 text-center"
          >
            <div className="relative flex h-16 w-16 items-center justify-center rounded-[22px] border border-white/15 bg-[#111216] shadow-[0_0_48px_rgba(37,99,235,0.38)]">
              <div className="absolute inset-0 rounded-[22px] bg-gradient-to-b from-blue-500/20 to-transparent" />
              <ScanLine className="relative h-7 w-7 text-white" />
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold tracking-[-0.03em] text-white sm:text-[42px]">
              Comflu
            </h1>
            <p className="mt-2 max-w-xs text-sm font-medium text-[#9CA3AF] sm:text-[15px]">
              Videoda gör, en iyi fiyatı yakala.
            </p>
          </motion.div>

          {/* Bottom Pill Action Stack */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.12, ease: SILKY_EASE }}
            className="relative z-10 mx-auto w-full max-w-sm px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))]"
          >
            <AnimatePresence mode="wait">
              {!emailStep ? (
                <motion.div
                  key="auth-providers"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.24, ease: SILKY_EASE }}
                  className="space-y-3"
                >
                  {/* 1. Pure White Pill: Continue with Apple */}
                  <button
                    type="button"
                    onClick={handleApple}
                    className="btn-sheen flex h-[52px] w-full touch-manipulation items-center justify-center gap-2.5 rounded-full bg-white px-5 text-sm font-semibold text-[#070709] shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-all duration-200 ease-comflu hover:bg-zinc-100 active:scale-[0.96]"
                  >
                    <svg className="h-[18px] w-[18px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                    </svg>
                    <span>Continue with Apple</span>
                  </button>

                  {/* 2. Pure White Pill: Continue with Google + Floating "Son kullanılan" badge */}
                  <div className="relative">
                    <span className="pointer-events-none absolute -top-2.5 right-4 z-10 rounded-full border border-blue-400/35 bg-[#2563EB] px-2.5 py-0.5 text-[10px] font-semibold tracking-tight text-white shadow-[0_6px_16px_rgba(37,99,235,0.45)]">
                      Son kullanılan
                    </span>
                    <button
                      type="button"
                      onClick={handleGoogle}
                      className="btn-sheen flex h-[52px] w-full touch-manipulation items-center justify-center gap-2.5 rounded-full bg-white px-5 text-sm font-semibold text-[#070709] shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-all duration-200 ease-comflu hover:bg-zinc-100 active:scale-[0.96]"
                    >
                      <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                        />
                        <path
                          fill="#34A853"
                          d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                  </div>

                  {/* 3. Dark Charcoal Glass Pill: E-posta ile devam et */}
                  <button
                    type="button"
                    onClick={() => setEmailStep(true)}
                    className="btn-sheen flex h-[52px] w-full touch-manipulation items-center justify-center gap-2.5 rounded-full border border-white/[0.12] bg-[#111216]/90 px-5 text-sm font-semibold text-white transition-all duration-200 ease-comflu hover:border-white/25 hover:bg-[#171920] active:scale-[0.96]"
                  >
                    <Mail className="h-4 w-4 text-[#9CA3AF]" />
                    <span>E-posta ile devam et</span>
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="auth-email-form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.24, ease: SILKY_EASE }}
                  onSubmit={handleEmailSubmit}
                  className="space-y-3 rounded-3xl border border-white/[0.09] bg-[#111216] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">E-posta ile Giriş</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailStep(false);
                        setEmailError(null);
                      }}
                      className="text-xs font-medium text-[#9CA3AF] hover:text-white"
                    >
                      Geri
                    </button>
                  </div>

                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    placeholder="ornek@eposta.com"
                    autoFocus
                    className="h-12 w-full rounded-full border border-white/[0.12] bg-[#070709] px-4 text-sm text-white placeholder:text-[#9CA3AF]/70 outline-none transition-colors focus:border-[#3B82F6]"
                  />

                  {emailError && (
                    <p className="px-2 text-xs font-medium text-rose-400">{emailError}</p>
                  )}

                  <button
                    type="submit"
                    className="btn-sheen flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-[#2563EB] text-sm font-semibold text-white transition-all ease-comflu hover:bg-[#3B82F6] active:scale-[0.96]"
                  >
                    <span>Devam Et</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* 4. Subtle Guest Link & Legal Footer */}
            <div className="mt-5 flex flex-col items-center gap-3 text-center">
              <button
                type="button"
                onClick={handleGuest}
                className="inline-flex min-h-[40px] touch-manipulation items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white/85 transition-all ease-comflu hover:text-white active:scale-[0.96]"
              >
                <span>Misafir olarak keşfet →</span>
              </button>

              <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF]/80">
                <button
                  type="button"
                  onClick={() => onOpenDocument('privacy')}
                  className="transition-colors hover:text-white hover:underline"
                >
                  Gizlilik Politikası
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenDocument('terms')}
                  className="transition-colors hover:text-white hover:underline"
                >
                  Kullanım Koşulları
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
