import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Lock,
  Mail,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { PRIVACY_POLICY_DOC, TERMS_OF_USE_DOC } from '../../data/legalTexts';
import { ComfluLogo } from './ComfluLogo';
import { WAITLIST_EMAIL } from './WaitlistModal';

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

interface WalkthroughStep {
  id: number;
  eyebrow: string;
  title: string;
  description: string;
}

const STEPS: WalkthroughStep[] = [
  {
    id: 0,
    eyebrow: 'ADIM 01',
    title: 'Reels Akışında Keşfet',
    description:
      'Dikey video akışında yukarı kaydırarak teknoloji, güzellik, moda ve ev ürünlerini gerçek kullanımda incele.',
  },
  {
    id: 1,
    eyebrow: 'ADIM 02',
    title: 'Tek Dokunuşla Tara',
    description:
      'Videodaki üründe Tara butonuna veya alttaki fiyat şeridine dokun; Comflu ürünü anında eşleştirsin.',
  },
  {
    id: 2,
    eyebrow: 'ADIM 03',
    title: 'En Uygun Doğrulanmış Fiyatı Yakala',
    description:
      'Amazon, Best Buy, Sephora ve Walmart gibi güvenilir ABD mağazalarını USD ($) bazında karşılaştır.',
  },
];

const StepPreviewDiscovery: React.FC = () => (
  <div className="relative mx-auto flex h-44 w-36 flex-col justify-between overflow-hidden rounded-[22px] border border-black/[0.08] bg-[#0B0C10] p-2.5 shadow-[0_16px_38px_rgba(0,0,0,0.35)] dark:border-white/[0.12] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'radial-gradient(circle at 50% 20%, rgba(37,99,235,0.32), transparent 62%)',
      }}
    />

    <div className="relative z-10 flex items-center justify-between">
      <span className="text-[10px] font-semibold text-white/90">Teknoloji</span>
      <span className="font-mono text-[9px] font-semibold text-[#10B981]">USD</span>
    </div>

    <div className="relative z-10 flex flex-col items-center gap-0.5 py-1">
      <div className="animate-swipe-up flex flex-col items-center text-white/80">
        <ChevronUp className="h-3.5 w-3.5 text-[#3B82F6]" />
        <ChevronUp className="-mt-2 h-3.5 w-3.5 text-white/60" />
      </div>
      <span className="text-[9px] font-semibold tracking-wide text-[#9CA3AF]">
        Yukarı Kaydır
      </span>
    </div>

    <motion.div
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3, delay: 0.1, ease: SILKY_EASE }}
      className="relative z-10 rounded-full border border-white/15 bg-black/75 px-2.5 py-1.5"
    >
      <div className="flex items-center justify-between gap-1">
        <span className="truncate text-[9px] font-semibold text-white">Sony XM5</span>
        <span className="font-mono text-[10px] font-bold tabular-nums text-[#10B981]">
          $348
        </span>
      </div>
    </motion.div>
  </div>
);

const StepPreviewScan: React.FC = () => (
  <div className="relative mx-auto flex h-44 w-48 items-center justify-center overflow-hidden rounded-[22px] border border-black/[0.08] bg-[#0B0C10] p-3.5 shadow-[0_16px_38px_rgba(0,0,0,0.35)] dark:border-white/[0.12] dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
    <div
      className="pointer-events-none absolute inset-0 opacity-20"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      }}
    />

    <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border border-white/10 bg-[#14161E]">
      <ScanLine className="h-8 w-8 text-white/85" />

      <motion.div
        animate={{ scale: [1.1, 1, 1.04, 1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: SILKY_EASE }}
        className="pointer-events-none absolute -inset-2.5"
      >
        <span className="absolute left-0 top-0 h-4 w-4 rounded-tl-lg border-l-2 border-t-2 border-[#3B82F6] shadow-[0_0_12px_rgba(59,130,246,0.9)]" />
        <span className="absolute right-0 top-0 h-4 w-4 rounded-tr-lg border-r-2 border-t-2 border-[#3B82F6] shadow-[0_0_12px_rgba(59,130,246,0.9)]" />
        <span className="absolute bottom-0 left-0 h-4 w-4 rounded-bl-lg border-b-2 border-l-2 border-[#3B82F6] shadow-[0_0_12px_rgba(59,130,246,0.9)]" />
        <span className="absolute bottom-0 right-0 h-4 w-4 rounded-br-lg border-b-2 border-r-2 border-[#3B82F6] shadow-[0_0_12px_rgba(59,130,246,0.9)]" />
      </motion.div>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden rounded-2xl">
        <div className="animate-scan-beam h-1 w-full bg-gradient-to-r from-transparent via-[#3B82F6] to-transparent shadow-[0_0_16px_#3B82F6]" />
      </div>
    </div>

    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.12, ease: SILKY_EASE }}
      className="absolute bottom-2.5 inline-flex items-center gap-1.5 rounded-full border border-blue-500/35 bg-[#2563EB]/20 px-2.5 py-0.5 text-[10px] font-semibold text-blue-200"
    >
      <Sparkles className="h-3 w-3 text-[#3B82F6]" />
      <span>Dyson Airwrap · $549</span>
    </motion.div>
  </div>
);

const StepPreviewCompare: React.FC = () => {
  const rows = [
    { store: 'Amazon', price: '$348', best: true },
    { store: 'Best Buy', price: '$364', best: false },
    { store: 'Walmart', price: '$376', best: false },
  ];

  return (
    <motion.div
      initial={{ y: 14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.32, ease: SILKY_EASE }}
      className="mx-auto w-full max-w-[260px] rounded-[20px] border border-black/[0.08] bg-[#F8F9FB] p-3 shadow-sm dark:border-white/[0.1] dark:bg-[#161820] dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)]"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B0B0F] dark:text-white">
          <TrendingDown className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
          <span>Canlı ABD Mağaza Analizi</span>
        </span>
        <span className="rounded-md bg-[#059669]/12 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
          En İyi Fiyat
        </span>
      </div>

      <div className="space-y-1.5">
        {rows.map((row, idx) => (
          <motion.div
            key={row.store}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25, delay: 0.08 + idx * 0.06, ease: SILKY_EASE }}
            className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
              row.best
                ? 'border-[#059669]/35 bg-[#059669]/10 dark:border-[#10B981]/40 dark:bg-[#10B981]/10'
                : 'border-black/[0.06] bg-white dark:border-white/[0.07] dark:bg-white/[0.03]'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#0B0B0F] dark:text-white">
                  {row.store}
                </span>
                {row.best && (
                  <span className="rounded bg-[#059669] px-1.5 py-0.5 text-[9px] font-bold text-white dark:bg-[#10B981] dark:text-[#070709]">
                    En Ucuz
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-[#52525B] dark:text-[#9CA3AF]">
                <ShieldCheck className="h-2.5 w-2.5 text-[#059669] dark:text-[#10B981]" />
                Doğrulandı · Stokta
              </span>
            </div>

            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                row.best
                  ? 'text-[#059669] dark:text-[#10B981]'
                  : 'text-[#0B0B0F] dark:text-white/90'
              }`}
            >
              {row.price}
            </span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export const HowToUseModal: React.FC = () => {
  const { state, dismissHowToUse, openWaitlistModal } = useComflu();
  const [activeTab, setActiveTab] = useState<'howto' | 'about'>(state.howToUseTab || 'howto');
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [privacyExpanded, setPrivacyExpanded] = useState(false);
  const [privacyTab, setPrivacyTab] = useState<'privacy' | 'terms'>('privacy');

  useEffect(() => {
    if (state.howToUseOpen) {
      setActiveTab(state.howToUseTab || 'howto');
      setStepIndex(0);
      setDirection(1);
      setPrivacyExpanded(false);
    }
  }, [state.howToUseOpen, state.howToUseTab]);

  useEffect(() => {
    if (!state.howToUseOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissHowToUse();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.howToUseOpen, dismissHowToUse]);

  if (typeof document === 'undefined') return null;

  const currentStep = STEPS[stepIndex];
  const activeLegalDoc = privacyTab === 'privacy' ? PRIVACY_POLICY_DOC : TERMS_OF_USE_DOC;

  const goTo = (idx: number) => {
    setDirection(idx >= stepIndex ? 1 : -1);
    setStepIndex(idx);
  };

  return createPortal(
    <AnimatePresence>
      {state.howToUseOpen && (
        <motion.div
          key="comflu-howto-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: SILKY_EASE }}
          role="dialog"
          aria-modal="true"
          aria-label="Comflu Rehber, Biz Kimiz ve Gizlilik Politikası"
          className="fixed inset-0 z-[9999] flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          {/* Clean dark scrim without backdrop-filter over active video for iPadOS Safari */}
          <div className="fixed inset-0 bg-black/60" onClick={dismissHowToUse} />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.3, ease: SILKY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-black/[0.08] bg-white text-[#0B0B0F] shadow-[0_28px_80px_rgba(15,23,42,0.22)] transition-colors duration-250 dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_32px_90px_rgba(0,0,0,0.78)] sm:rounded-[28px]"
          >
            {/* Header with Official Comflu Logo */}
            <div className="flex shrink-0 items-center justify-between border-b border-black/[0.07] px-5 py-3.5 dark:border-white/[0.08]">
              <ComfluLogo
                variant="horizontal"
                size="sm"
                withBadge
                subtitle="Görsel Keşif & Canlı Fiyat Karşılaştırma"
              />

              <button
                type="button"
                onClick={dismissHowToUse}
                aria-label="Kapat"
                className="flex h-9 w-9 min-h-[40px] min-w-[40px] touch-manipulation items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.04] text-[#52525B] transition-colors hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.09] dark:bg-white/[0.05] dark:text-[#9CA3AF] dark:hover:bg-white/[0.12] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Top Segmented Switcher: "Nasıl Kullanılır" | "Biz Kimiz?" */}
            <div className="shrink-0 px-5 pt-4">
              <div className="grid grid-cols-2 gap-1 rounded-2xl border border-black/[0.07] bg-[#F5F5F7] p-1 dark:border-white/[0.08] dark:bg-[#070709]">
                <button
                  type="button"
                  onClick={() => setActiveTab('howto')}
                  className={`h-9 rounded-xl text-xs font-semibold transition-all duration-200 ease-comflu ${
                    activeTab === 'howto'
                      ? 'bg-white text-[#0B1226] shadow-xs dark:bg-[#2563EB] dark:text-white'
                      : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                  }`}
                >
                  Nasıl Kullanılır
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('about')}
                  className={`h-9 rounded-xl text-xs font-semibold transition-all duration-200 ease-comflu ${
                    activeTab === 'about'
                      ? 'bg-white text-[#0B1226] shadow-xs dark:bg-[#2563EB] dark:text-white'
                      : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                  }`}
                >
                  Biz Kimiz?
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-5">
              <AnimatePresence mode="wait">
                {activeTab === 'howto' ? (
                  <motion.div
                    key="tab-howto"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: SILKY_EASE }}
                  >
                    {/* Step Selector */}
                    <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-black/[0.06] bg-[#F5F5F7] p-1 dark:border-white/[0.07] dark:bg-white/[0.03]">
                      {STEPS.map((s, idx) => {
                        const active = idx === stepIndex;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => goTo(idx)}
                            className={`rounded-xl py-1.5 text-[11px] font-semibold transition-all duration-200 ease-comflu active:scale-[0.97] ${
                              active
                                ? 'bg-white text-[#0B1226] shadow-xs dark:bg-white/[0.12] dark:text-white'
                                : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                            }`}
                          >
                            {idx + 1}. {idx === 0 ? 'Keşfet' : idx === 1 ? 'Tara' : 'Karşılaştır'}
                          </button>
                        );
                      })}
                    </div>

                    {/* Animated Walkthrough Stage */}
                    <div className="relative overflow-hidden py-2">
                      <AnimatePresence mode="wait" custom={direction}>
                        <motion.div
                          key={currentStep.id}
                          custom={direction}
                          initial={{ opacity: 0, x: direction > 0 ? 28 : -28 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: direction > 0 ? -28 : 28 }}
                          transition={{ duration: 0.26, ease: SILKY_EASE }}
                          className="flex flex-col items-center text-center"
                        >
                          <div className="mb-3.5 flex h-44 w-full items-center justify-center">
                            {stepIndex === 0 && <StepPreviewDiscovery />}
                            {stepIndex === 1 && <StepPreviewScan />}
                            {stepIndex === 2 && <StepPreviewCompare />}
                          </div>

                          <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#2563EB] dark:text-[#3B82F6]">
                            {currentStep.eyebrow}
                          </span>
                          <h2 className="mt-1 font-display text-lg font-bold tracking-[-0.03em] text-[#0B0B0F] dark:text-white">
                            {currentStep.title}
                          </h2>
                          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                            {currentStep.description}
                          </p>
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    {/* Progress Dots */}
                    <div className="mt-2 mb-4 flex items-center justify-center gap-2">
                      {STEPS.map((s, idx) => {
                        const active = idx === stepIndex;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => goTo(idx)}
                            aria-label={`Adım ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all duration-300 ease-comflu ${
                              active
                                ? 'w-7 bg-[#2563EB] dark:bg-[#3B82F6]'
                                : 'w-2 bg-black/15 hover:bg-black/30 dark:bg-white/20 dark:hover:bg-white/35'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="tab-about"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: SILKY_EASE }}
                    className="mb-4 space-y-4 py-1"
                  >
                    <div className="rounded-2xl border border-black/[0.07] bg-[#F8F9FB] p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
                      <div className="mb-3 flex items-center gap-2.5">
                        <ComfluLogo variant="mark" size="md" withBadge />
                        <div>
                          <h2 className="font-display text-base font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
                            Alışverişi Videonun İçine Taşıyoruz
                          </h2>
                          <p className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                            comflu.app · Yeni Nesil Görsel Keşif
                          </p>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-[#3F3F46] dark:text-[#D1D5DB]">
                        Comflu, sıkıcı metin tabanlı alışveriş siteleri ve 10 farklı sekmede fiyat
                        arama dönemini bitirmek için doğdu. Gerçek videolarda gördüğün ürünleri
                        anında tanıman ve güvenilir mağazalardaki güncel USD ($) fiyatlarını tek
                        dokunuşla karşılaştırman için çalışıyoruz.
                      </p>

                      <p className="mt-2.5 text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                        Amacımız basit: İzlerken beğendiğin bir kulaklığı, ayakkabıyı ya da
                        güzellik ürününü saniyeler içinde doğru modeliyle bul, gereksiz sekmeler
                        arasında kaybolmadan en şeffaf fiyatı gör.
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-2xl border border-black/[0.06] bg-[#F5F5F7] px-2.5 py-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
                        <p className="font-display text-sm font-bold text-[#0B1226] dark:text-white">
                          Görsel Akış
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#52525B] dark:text-[#9CA3AF]">
                          Gerçek video deneyimi
                        </p>
                      </div>
                      <div className="rounded-2xl border border-black/[0.06] bg-[#F5F5F7] px-2.5 py-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
                        <p className="font-display text-sm font-bold text-[#0B1226] dark:text-white">
                          Tek Sekme
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#52525B] dark:text-[#9CA3AF]">
                          Anlık mağaza kıyaslama
                        </p>
                      </div>
                      <div className="rounded-2xl border border-black/[0.06] bg-[#F5F5F7] px-2.5 py-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
                        <p className="font-display text-sm font-bold text-[#059669] dark:text-[#10B981]">
                          Şeffaf USD
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#52525B] dark:text-[#9CA3AF]">
                          Doğrulanmış perakende
                        </p>
                      </div>
                    </div>

                    {/* Direct Contact Card */}
                    <a
                      href={`mailto:${WAITLIST_EMAIL}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#2563EB]/25 bg-[#EEF4FF]/80 px-4 py-3 text-left transition-colors hover:border-[#2563EB]/50 dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/12"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                          <Mail className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
                            Doğrudan İletişim &amp; İş Birliği
                          </p>
                          <p className="truncate font-mono text-xs font-bold text-[#0B1226] dark:text-white">
                            {WAITLIST_EMAIL}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Expandable Privacy Policy Strip */}
              <div className="rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#059669]/12 text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#0B0B0F] dark:text-white">
                        Gizlilik Politikası (Erken Önizleme)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setPrivacyExpanded((prev) => !prev)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#2563EB] transition-colors hover:bg-[#2563EB]/10 dark:text-[#60A5FA]"
                      >
                        <span>{privacyExpanded ? 'Gizle' : 'Oku'}</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            privacyExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                      Comflu şu an erken önizleme aşamasındadır ve kişisel hesap verisi toplamaz.
                      Kaydedilen ürünler ve tema tercihin yalnızca kendi tarayıcında saklanır.
                    </p>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {privacyExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: SILKY_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 border-t border-black/[0.07] pt-3 dark:border-white/[0.08]">
                        <div className="mb-2.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPrivacyTab('privacy')}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              privacyTab === 'privacy'
                                ? 'bg-[#0B1226] text-white dark:bg-white dark:text-[#070709]'
                                : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                            }`}
                          >
                            Gizlilik Politikası
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrivacyTab('terms')}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              privacyTab === 'terms'
                                ? 'bg-[#0B1226] text-white dark:bg-white dark:text-[#070709]'
                                : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                            }`}
                          >
                            Kullanım Koşulları
                          </button>
                        </div>

                        <div className="max-h-44 space-y-2.5 overflow-y-auto overscroll-contain pr-1 text-[11px] leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                          <p className="font-medium text-[#0B0B0F] dark:text-white/90">
                            {activeLegalDoc.intro}
                          </p>
                          {activeLegalDoc.sections.map((sec) => (
                            <div key={sec.heading}>
                              <h4 className="font-semibold text-[#0B0B0F] dark:text-white">
                                {sec.heading}
                              </h4>
                              {sec.body.map((paragraph, pIdx) => (
                                <p key={pIdx} className="mt-0.5">
                                  {paragraph}
                                </p>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Footer CTA + Early Access Link */}
            <div className="shrink-0 space-y-2.5 border-t border-black/[0.07] bg-white px-5 pt-3.5 pb-[max(1.1rem,env(safe-area-inset-bottom))] dark:border-white/[0.08] dark:bg-[#111216]">
              <button
                type="button"
                onClick={dismissHowToUse}
                className="btn-sheen flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#0B1226] text-sm font-semibold text-white shadow-[0_10px_28px_rgba(11,18,38,0.25)] transition-all duration-200 ease-comflu hover:bg-[#2563EB] active:scale-[0.96] dark:bg-[#2563EB] dark:shadow-[0_10px_28px_rgba(37,99,235,0.34)] dark:hover:bg-[#3B82F6]"
              >
                <span>Anladım &amp; Keşfetmeye Başla</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    dismissHowToUse();
                    openWaitlistModal('Erken Erişim');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[#52525B] transition-colors hover:text-[#2563EB] dark:text-[#9CA3AF] dark:hover:text-[#60A5FA]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#3B82F6]" />
                  <span>Erken Erişime Katıl →</span>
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
