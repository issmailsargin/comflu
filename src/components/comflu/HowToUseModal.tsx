import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronUp,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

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
      'Dikey video akışında yukarı kaydırarak teknoloji, moda ve ev ürünlerini gerçek kullanımda keşfet.',
  },
  {
    id: 1,
    eyebrow: 'ADIM 02',
    title: 'Tek Dokunuşla Tara',
    description:
      'Beğendiğin üründe Tara butonuna dokun; Comflu ürünü saniyeler içinde tanıyıp modelini eşleştirsin.',
  },
  {
    id: 2,
    eyebrow: 'ADIM 03',
    title: 'En İyi Fiyatı Karşılaştır',
    description:
      'Güvenilir mağazaları en ucuzdan pahalıya karşılaştır, 30 günlük grafikle gerçek indirimi yakala.',
  },
];

const StepPreviewDiscovery: React.FC = () => (
  <div className="relative mx-auto flex h-56 w-40 flex-col justify-between overflow-hidden rounded-[24px] border border-white/[0.12] bg-[#0B0C10] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
    {/* Ambient top glow */}
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'radial-gradient(circle at 50% 20%, rgba(37,99,235,0.28), transparent 62%)',
      }}
    />

    <div className="relative z-10 flex items-center justify-between">
      <span className="rounded-full border border-white/10 bg-white/[0.08] px-2 py-0.5 text-[9px] font-semibold text-white/90">
        Teknoloji
      </span>
      <span className="h-2 w-2 rounded-full bg-[#3B82F6] shadow-[0_0_10px_#3B82F6]" />
    </div>

    {/* Swipe-up animated cue */}
    <div className="relative z-10 flex flex-col items-center gap-1 py-2">
      <div className="animate-swipe-up flex flex-col items-center text-white/80">
        <ChevronUp className="h-4 w-4 text-[#3B82F6]" />
        <ChevronUp className="-mt-2.5 h-4 w-4 text-white/60" />
      </div>
      <span className="text-[9px] font-semibold tracking-wide text-[#9CA3AF]">
        Yukarı Kaydır
      </span>
    </div>

    {/* Floating Product Mini-Card */}
    <motion.div
      initial={{ y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.34, delay: 0.12, ease: SILKY_EASE }}
      className="relative z-10 rounded-xl border border-white/[0.1] bg-[#14161D] p-2.5"
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-white">Sony WH-1000XM5</span>
      </div>
      <div className="mt-1 flex items-baseline justify-between">
        <span className="font-mono text-xs font-bold tabular-nums text-[#10B981]">
          ₺11.490
        </span>
        <span className="text-[9px] font-medium text-[#9CA3AF]">4 mağaza</span>
      </div>
    </motion.div>
  </div>
);

const StepPreviewScan: React.FC = () => (
  <div className="relative mx-auto flex h-56 w-52 items-center justify-center overflow-hidden rounded-[24px] border border-white/[0.12] bg-[#0B0C10] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
    {/* Subtle grid lines */}
    <div
      className="pointer-events-none absolute inset-0 opacity-20"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    />

    {/* Product Silhouette Card */}
    <div className="relative flex h-28 w-28 items-center justify-center rounded-2xl border border-white/10 bg-[#14161E]">
      <ScanLine className="h-9 w-9 text-white/80" />

      {/* Glowing Sapphire AR Scan Brackets */}
      <motion.div
        animate={{ scale: [1.12, 1, 1.04, 1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: SILKY_EASE }}
        className="pointer-events-none absolute -inset-3"
      >
        <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-[#3B82F6] shadow-[0_0_14px_rgba(59,130,246,0.9)]" />
        <span className="absolute right-0 top-0 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-[#3B82F6] shadow-[0_0_14px_rgba(59,130,246,0.9)]" />
        <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-[#3B82F6] shadow-[0_0_14px_rgba(59,130,246,0.9)]" />
        <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-[#3B82F6] shadow-[0_0_14px_rgba(59,130,246,0.9)]" />
      </motion.div>

      {/* Moving Sapphire Scan Beam */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden rounded-2xl">
        <div className="animate-scan-beam h-1 w-full bg-gradient-to-r from-transparent via-[#3B82F6] to-transparent shadow-[0_0_18px_#3B82F6]" />
      </div>
    </div>

    {/* Match Lock Pill */}
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.16, ease: SILKY_EASE }}
      className="absolute bottom-3 inline-flex items-center gap-1.5 rounded-full border border-blue-500/35 bg-[#2563EB]/20 px-3 py-1 text-[10px] font-semibold text-blue-200"
    >
      <Sparkles className="h-3 w-3 text-[#3B82F6]" />
      <span>%98 Görsel Eşleşme</span>
    </motion.div>
  </div>
);

const StepPreviewCompare: React.FC = () => {
  const rows = [
    { store: 'Amazon TR', price: '₺11.490', best: true, trust: '98%' },
    { store: 'Hepsiburada', price: '₺12.199', best: false, trust: '97%' },
    { store: 'Trendyol', price: '₺12.490', best: false, trust: '96%' },
  ];

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: SILKY_EASE }}
      className="mx-auto w-full max-w-[260px] rounded-[22px] border border-white/[0.1] bg-[#111216] p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white">
          <TrendingDown className="h-3.5 w-3.5 text-[#10B981]" />
          <span>Canlı Mağaza Analizi</span>
        </span>
        <span className="rounded-md bg-[#10B981]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#10B981]">
          En İyi Fiyat
        </span>
      </div>

      <div className="space-y-2">
        {rows.map((row, idx) => (
          <motion.div
            key={row.store}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, delay: 0.1 + idx * 0.08, ease: SILKY_EASE }}
            className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
              row.best
                ? 'border-[#10B981]/40 bg-[#10B981]/10'
                : 'border-white/[0.07] bg-white/[0.03]'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-white">{row.store}</span>
                {row.best && (
                  <span className="rounded bg-[#10B981] px-1.5 py-0.5 text-[9px] font-bold text-[#070709]">
                    En Ucuz
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-[#9CA3AF]">
                <ShieldCheck className="h-2.5 w-2.5 text-[#10B981]" />
                {row.trust} Güven
              </span>
            </div>

            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                row.best ? 'text-[#10B981]' : 'text-white/90'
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
  const { state, dismissHowToUse } = useComflu();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    if (state.howToUseOpen) {
      setStepIndex(0);
      setDirection(1);
    }
  }, [state.howToUseOpen]);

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
  const isLast = stepIndex === STEPS.length - 1;

  const goNext = () => {
    if (isLast) {
      dismissHowToUse();
      return;
    }
    setDirection(1);
    setStepIndex((prev) => Math.min(STEPS.length - 1, prev + 1));
  };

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
          aria-label="Nasıl Kullanılır"
          className="fixed inset-0 z-[9999] flex items-end justify-center p-0 sm:items-center sm:p-4"
        >
          {/* Clean dark scrim without backdrop-filter over active video for iPadOS Safari */}
          <div className="fixed inset-0 bg-black/65" onClick={dismissHowToUse} />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.32, ease: SILKY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-white/[0.09] bg-[#111216] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB]/20 text-[#3B82F6]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span className="font-display text-sm font-bold text-white">
                  Nasıl Kullanılır?
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={dismissHowToUse}
                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-[#9CA3AF] transition-colors hover:bg-white/[0.06] hover:text-white active:scale-[0.96]"
                >
                  Geç
                </button>
                <button
                  type="button"
                  onClick={dismissHowToUse}
                  aria-label="Kapat"
                  className="flex h-9 w-9 touch-manipulation items-center justify-center rounded-full border border-white/[0.09] bg-white/[0.04] text-[#9CA3AF] transition-colors hover:text-white active:scale-[0.96]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Animated Slide Stage */}
            <div className="relative overflow-hidden px-6 pt-6 pb-4">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={currentStep.id}
                  custom={direction}
                  initial={{ opacity: 0, x: direction > 0 ? 36 : -36 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction > 0 ? -36 : 36 }}
                  transition={{ duration: 0.3, ease: SILKY_EASE }}
                  className="flex flex-col items-center text-center"
                >
                  <div className="mb-6 flex h-56 w-full items-center justify-center">
                    {stepIndex === 0 && <StepPreviewDiscovery />}
                    {stepIndex === 1 && <StepPreviewScan />}
                    {stepIndex === 2 && <StepPreviewCompare />}
                  </div>

                  <span className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#3B82F6]">
                    {currentStep.eyebrow}
                  </span>
                  <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-white">
                    {currentStep.title}
                  </h2>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#9CA3AF]">
                    {currentStep.description}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Progress Pills & Primary CTA */}
            <div className="space-y-4 px-6 pt-2">
              <div className="flex items-center justify-center gap-2">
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
                          ? 'w-8 bg-[#3B82F6]'
                          : 'w-2 bg-white/20 hover:bg-white/35'
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goNext}
                className="btn-sheen flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-[#070709] shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition-all duration-200 ease-comflu hover:bg-zinc-100 active:scale-[0.96]"
              >
                <span>{isLast ? 'Keşfetmeye Başla' : 'Sonraki'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
