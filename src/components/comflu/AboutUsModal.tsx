import React from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Mail, ScanLine, ShieldCheck, Tag, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

const ISMAIL_EMAIL = 'sarginismail6@gmail.com';
const YUSUF_EMAIL = 'yusufakdis60@gmail.com';

const CORE_LOOP = [
  { label: 'Keşfet', detail: 'Kısa video akışı' },
  { label: 'Güven', detail: 'Doğrulanmış satıcılar' },
  { label: 'Karşılaştır', detail: 'Canlı fiyat analizi' },
  { label: 'Satın Al', detail: 'Tek dokunuşla en iyi fiyat' },
];

interface AboutUsModalProps {
  onOpenDocument?: (doc: 'privacy' | 'terms') => void;
}

export const AboutUsModal: React.FC<AboutUsModalProps> = ({ onOpenDocument }) => {
  const { state, setAboutModalOpen, openWaitlistModal } = useComflu();

  if (!state.aboutModalOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="who-we-are-title"
    >
      <div
        className="animate-fade-in absolute inset-0 bg-black/65"
        onClick={() => setAboutModalOpen(false)}
      />

      <div className="animate-sheet-rise relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-white/[0.1] bg-[#111216] text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]">
        {/* Mobile grab handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" />

        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.08] bg-[#111216] px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-[0_6px_20px_rgba(37,99,235,0.4)]">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <p
                id="who-we-are-title"
                className="font-display text-sm font-bold tracking-[-0.02em] text-white"
              >
                Biz Kimiz
              </p>
              <p className="text-[11px] font-medium text-[#9CA3AF]">
                Çocukluk Arkadaşları &amp; Kurucu Ortaklar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAboutModalOpen(false)}
            aria-label="Hakkımızda penceresini kapat"
            className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.05] text-white/70 transition-all hover:bg-white/[0.12] hover:text-white active:scale-[0.96]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:space-y-7 sm:p-7">
          {/* Section 1: Our Story */}
          <section>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#60A5FA] uppercase">
              Hikayemiz
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-white sm:text-[26px]">
              Built by Two Childhood Friends.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#9CA3AF]">
              We are İsmail and Yusuf — two high school students and childhood friends who grew up
              in the same hometown, sharing ideas and big ambitions from an early age. Even when
              our educational journeys took us to different schools, our friendship and shared
              passion for technology, innovation, and entrepreneurship only grew stronger. That
              shared drive led us to co-found Comflu.
            </p>
          </section>

          {/* Section 2: Mission Callout */}
          <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 sm:p-5">
            <p className="text-[11px] font-bold tracking-[0.14em] text-emerald-400 uppercase">
              Misyonumuz
            </p>
            <p className="mt-2 text-sm font-medium leading-relaxed text-white/90">
              Keşfet → Güven → Karşılaştır → Satın Al. Comflu, kısa videoları ve fotoğrafları
              saniyeler içinde görsel ürün keşfine dönüştürerek en iyi fiyatı şeffaf biçimde
              karşılaştırır.
            </p>

            {/* Core Loop Strip */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CORE_LOOP.map((step, idx) => (
                <div
                  key={step.label}
                  className="relative rounded-xl border border-emerald-500/20 bg-[#111216]/90 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-emerald-400">
                      0{idx + 1}
                    </span>
                    {idx < CORE_LOOP.length - 1 && (
                      <ArrowRight className="hidden h-3 w-3 text-emerald-400/50 sm:block" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-white">{step.label}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#9CA3AF]">{step.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Founding Team */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-white/40 uppercase">
                  Kurucu Ekip
                </p>
                <h3 className="mt-1 font-display text-lg font-bold tracking-[-0.02em] text-white">
                  Meet the Co-Founders
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9CA3AF]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Videoda Gör, En İyi Fiyatı Yakala
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Card 1: İsmail Sargın */}
              <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#16181E] p-5 transition-all hover:border-white/[0.16]">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB] font-display text-sm font-bold text-white">
                      İS
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-display text-base font-bold text-white">
                        İsmail Sargın
                      </h4>
                      <p className="text-xs font-semibold text-emerald-400">
                        Co-Founder &amp; Lead Engineer
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-[#9CA3AF]">
                    Leads Comflu&apos;s technical architecture, full-stack engineering, and visual
                    recognition pipeline—turning complex ideas into a fast, working product.
                  </p>
                </div>

                <div className="mt-4 border-t border-white/[0.07] pt-3.5">
                  <a
                    href={`mailto:${ISMAIL_EMAIL}`}
                    className="ease-comflu inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-white hover:text-[#070709]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{ISMAIL_EMAIL}</span>
                  </a>
                </div>
              </article>

              {/* Card 2: Yusuf Akdiş */}
              <article className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#16181E] p-5 transition-all hover:border-white/[0.16]">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 font-display text-sm font-bold text-white">
                      YA
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-display text-base font-bold text-white">
                        Yusuf Akdiş
                      </h4>
                      <p className="text-xs font-semibold text-emerald-400">
                        Co-Founder &amp; Product Strategy
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-[#9CA3AF]">
                    Leads product vision, user research, business modeling, and
                    partnerships—focused on identifying real shopping pain points and scaling Comflu
                    globally.
                  </p>
                </div>

                <div className="mt-4 border-t border-white/[0.07] pt-3.5">
                  <a
                    href={`mailto:${YUSUF_EMAIL}`}
                    className="ease-comflu inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-white hover:text-[#070709]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{YUSUF_EMAIL}</span>
                  </a>
                </div>
              </article>
            </div>
          </section>

          {/* Closing Statement */}
          <blockquote className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-4 text-sm leading-relaxed font-medium text-white/80">
            For us, Comflu is more than a startup. It is proof that two high school founders with
            complementary strengths and a long-lasting friendship can turn an ambitious idea into
            reality.
          </blockquote>

          {/* Footer CTA */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#16181E] px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
            <div className="flex items-center gap-2.5">
              <Tag className="h-4 w-4 shrink-0 text-emerald-400" />
              <p className="text-xs font-medium text-[#9CA3AF]">
                Erken erişim, içerik üretici iş birlikleri veya iletişim için bize katıl.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAboutModalOpen(false);
                openWaitlistModal('Investor & Partner Access');
              }}
              className="btn-sheen ease-comflu flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#070709] transition-all hover:bg-[#3B82F6] hover:text-white active:scale-[0.96] sm:w-auto"
            >
              Bekleme Listesine Katıl
            </button>
          </div>

          {onOpenDocument && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-xs text-[#9CA3AF]">
              <span>Comflu · comflu.app · contact.comflu@gmail.com</span>
              <div className="flex items-center gap-3 font-semibold text-white/80">
                <button
                  type="button"
                  onClick={() => onOpenDocument('privacy')}
                  className="hover:text-white hover:underline"
                >
                  Gizlilik Politikası
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenDocument('terms')}
                  className="hover:text-white hover:underline"
                >
                  Kullanım Koşulları
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
