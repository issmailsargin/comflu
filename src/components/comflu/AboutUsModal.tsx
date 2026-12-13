import React from 'react';
import { ArrowRight, Mail, ScanLine, ShieldCheck, Sparkles, Tag, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

const ISMAIL_EMAIL = 'sarginismail6@gmail.com';
const YUSUF_EMAIL = ''; // Populate with Yusuf Akdis's email when available

const CORE_LOOP = [
  { label: 'Discover', detail: 'Short-form video feed' },
  { label: 'Trust', detail: 'Verified value & quality' },
  { label: 'Compare', detail: 'Live global retailers' },
  { label: 'Buy', detail: 'Lowest price in 1 tap' },
];

export const AboutUsModal: React.FC = () => {
  const { state, setAboutModalOpen, openWaitlistModal } = useComflu();

  if (!state.aboutModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
        onClick={() => setAboutModalOpen(false)}
      />

      <div className="animate-sheet-rise relative z-10 max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-slate-200/80 bg-white shadow-[0_32px_90px_rgba(15,23,42,0.22)]">
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-950 text-white">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <p className="font-[var(--font-display)] text-sm font-bold tracking-tight text-slate-950">
                About Comflu
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                Mission & Founding Team
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAboutModalOpen(false)}
            aria-label="Close About Us modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition-all hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-7 p-6 sm:p-7">
          {/* Section 1: Mission */}
          <section>
            <p className="text-[11px] font-bold tracking-[0.14em] text-emerald-600 uppercase">
              Our Mission
            </p>
            <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-tight text-slate-950 sm:text-[26px]">
              Shop the Video, Pay the Lowest.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              AI-powered video shopping and real-time price intelligence. Discover products through
              short videos, verify real value, and buy at the lowest price instantly.
            </p>

            {/* Core Loop Strip */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {CORE_LOOP.map((step, idx) => (
                <div
                  key={step.label}
                  className="relative rounded-2xl border border-slate-100 bg-slate-50/90 px-3.5 py-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-slate-400">
                      0{idx + 1}
                    </span>
                    {idx < CORE_LOOP.length - 1 && (
                      <ArrowRight className="hidden h-3 w-3 text-slate-300 sm:block" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-950">{step.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{step.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="h-px bg-slate-100" />

          {/* Section 2: Meet the Founders */}
          <section>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
                  Leadership
                </p>
                <h3 className="mt-1 font-[var(--font-display)] text-lg font-bold tracking-tight text-slate-950">
                  Meet the Founders
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Building Global Commerce AI
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Card 1: İsmail Sargın */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 font-[var(--font-display)] text-sm font-bold text-white">
                      İS
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-[var(--font-display)] text-base font-bold text-slate-950">
                        İsmail Sargın
                      </h4>
                      <p className="text-xs font-semibold text-emerald-700">
                        Co-Founder & CTO (Lead Engineer)
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-slate-600">
                    Leads full-stack architecture, AI visual product recognition pipelines,
                    price-matching infrastructure, and system engineering.
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <a
                    href={`mailto:${ISMAIL_EMAIL}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 transition-all hover:border-slate-950 hover:bg-slate-950 hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{ISMAIL_EMAIL}</span>
                  </a>
                </div>
              </article>

              {/* Card 2: Yusuf Akdiş */}
              <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 font-[var(--font-display)] text-sm font-bold text-white">
                      YA
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-[var(--font-display)] text-base font-bold text-slate-950">
                        Yusuf Akdiş
                      </h4>
                      <p className="text-xs font-semibold text-emerald-700">
                        Co-Founder & Head of Product & Strategy
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-slate-600">
                    Leads product vision, go-to-market strategy, creator ecosystem design, and
                    strategic partnerships.
                  </p>
                </div>

                {YUSUF_EMAIL ? (
                  <div className="mt-4 border-t border-slate-100 pt-3.5">
                    <a
                      href={`mailto:${YUSUF_EMAIL}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 transition-all hover:border-slate-950 hover:bg-slate-950 hover:text-white"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{YUSUF_EMAIL}</span>
                    </a>
                  </div>
                ) : (
                  <div className="mt-4 border-t border-slate-100 pt-3.5">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                      <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                      Product Strategy & Creator Partnerships
                    </div>
                  </div>
                )}
              </article>
            </div>
          </section>

          {/* Footer CTA */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Tag className="h-4 w-4 text-emerald-600" />
              <p className="text-xs font-medium text-slate-600">
                Interested in early creator access, partnerships, or investor updates?
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAboutModalOpen(false);
                openWaitlistModal('Investor & Partner Access');
              }}
              className="shrink-0 rounded-xl bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-95"
            >
              Join Waitlist
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
