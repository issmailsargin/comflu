import React from 'react';
import { ArrowRight, Mail, ScanLine, ShieldCheck, Tag, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

const ISMAIL_EMAIL = 'sarginismail6@gmail.com';
const YUSUF_EMAIL = 'yusufakdis60@gmail.com';

const CORE_LOOP = [
  { label: 'Discover', detail: 'Short-form video feed' },
  { label: 'Trust', detail: 'Verified value & quality' },
  { label: 'Compare', detail: 'Live global retailers' },
  { label: 'Buy', detail: 'Lowest price in 1 tap' },
];

interface AboutUsModalProps {
  onOpenDocument?: (doc: 'privacy' | 'terms') => void;
}

export const AboutUsModal: React.FC<AboutUsModalProps> = ({ onOpenDocument }) => {
  const { state, setAboutModalOpen, openWaitlistModal } = useComflu();

  if (!state.aboutModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="who-we-are-title"
    >
      <div
        className="animate-fade-in absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
        onClick={() => setAboutModalOpen(false)}
      />

      <div className="animate-sheet-rise relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-slate-200/80 bg-white shadow-[0_32px_90px_rgba(15,23,42,0.22)] sm:rounded-[28px]">
        {/* Mobile grab handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden" />

        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-3.5 backdrop-blur-md sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <p
                id="who-we-are-title"
                className="font-[var(--font-display)] text-sm font-bold tracking-tight text-slate-950"
              >
                Who We Are
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                Childhood Friends &amp; High School Co-Founders
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAboutModalOpen(false)}
            aria-label="Close Who We Are modal"
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition-all hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:space-y-7 sm:p-7">
          {/* Section 1: Our Story */}
          <section>
            <p className="text-[11px] font-bold tracking-[0.14em] text-blue-600 uppercase">
              Our Story
            </p>
            <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-tight text-slate-950 sm:text-[26px]">
              Built by Two Childhood Friends.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              We are İsmail and Yusuf — two high school students and childhood friends who grew up
              in the same hometown, sharing ideas and big ambitions from an early age. Even when
              our educational journeys took us to different schools, our friendship and shared
              passion for technology, innovation, and entrepreneurship only grew stronger. That
              shared drive led us to co-found Comflu.
            </p>
          </section>

          {/* Section 2: Mission Callout */}
          <section className="rounded-2xl border border-emerald-200/90 bg-emerald-50/55 p-4 sm:p-5">
            <p className="text-[11px] font-bold tracking-[0.14em] text-emerald-700 uppercase">
              Our Mission
            </p>
            <p className="mt-2 text-sm font-medium leading-relaxed text-slate-800">
              Discover → Trust → Compare → Buy. Comflu turns short-form videos and photos into
              instant AI-powered visual commerce—identifying products, analyzing value, and finding
              the lowest price across retailers in seconds.
            </p>

            {/* Core Loop Strip */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CORE_LOOP.map((step, idx) => (
                <div
                  key={step.label}
                  className="relative rounded-xl border border-emerald-200/60 bg-white/90 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-emerald-700">
                      0{idx + 1}
                    </span>
                    {idx < CORE_LOOP.length - 1 && (
                      <ArrowRight className="hidden h-3 w-3 text-emerald-300 sm:block" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-950">{step.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{step.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Founding Team */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
                  Founding Team
                </p>
                <h3 className="mt-1 font-[var(--font-display)] text-lg font-bold tracking-tight text-slate-950">
                  Meet the Co-Founders
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Find What You See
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
                        Co-Founder &amp; Lead Engineer
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-slate-600">
                    Leads Comflu&apos;s technical architecture, full-stack engineering, and AI
                    visual recognition pipeline—turning complex ideas into a fast, working product.
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <a
                    href={`mailto:${ISMAIL_EMAIL}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 transition-all hover:border-slate-950 hover:bg-slate-950 hover:text-white"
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
                        Co-Founder &amp; Product Strategy
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-slate-600">
                    Leads product vision, user research, business modeling, and
                    partnerships—focused on identifying real shopping pain points and scaling Comflu
                    globally.
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <a
                    href={`mailto:${YUSUF_EMAIL}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 transition-all hover:border-slate-950 hover:bg-slate-950 hover:text-white"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{YUSUF_EMAIL}</span>
                  </a>
                </div>
              </article>
            </div>
          </section>

          {/* Closing Statement */}
          <blockquote className="rounded-2xl border border-slate-200/80 bg-slate-50/90 px-5 py-4 text-sm leading-relaxed font-medium text-slate-700">
            For us, Comflu is more than a startup. It is proof that two high school founders with
            complementary strengths and a long-lasting friendship can turn an ambitious idea into
            reality.
          </blockquote>

          {/* Footer CTA */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:items-center sm:px-5">
            <div className="flex items-center gap-2.5">
              <Tag className="h-4 w-4 shrink-0 text-emerald-600" />
              <p className="text-xs font-medium text-slate-600">
                Interested in early access, creator partnerships, or connecting with us?
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAboutModalOpen(false);
                openWaitlistModal('Investor & Partner Access');
              }}
              className="flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-95 sm:w-auto"
            >
              Join Waitlist
            </button>
          </div>

          {onOpenDocument && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>Comflu · comflu.app · contact.comflu@gmail.com</span>
              <div className="flex items-center gap-3 font-semibold text-slate-700">
                <button
                  type="button"
                  onClick={() => onOpenDocument('privacy')}
                  className="hover:text-slate-950 hover:underline"
                >
                  Privacy Policy
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenDocument('terms')}
                  className="hover:text-slate-950 hover:underline"
                >
                  Terms of Use
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
