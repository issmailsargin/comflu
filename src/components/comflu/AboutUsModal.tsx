import React from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Mail, ScanLine, ShieldCheck, Tag, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

const ISMAIL_EMAIL = 'sarginismail6@gmail.com';
const YUSUF_EMAIL = 'yusufakdis60@gmail.com';

const CORE_LOOP = [
  { label: 'Keşfet', detail: 'Kısa video akışı' },
  { label: 'Güven', detail: 'Doğrulanmış satıcılar' },
  { label: 'Karşılaştır', detail: 'Canlı USD analizi' },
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
        className="animate-fade-in absolute inset-0 bg-black/55 dark:bg-black/70"
        onClick={() => setAboutModalOpen(false)}
      />

      <div className="animate-modal-spring relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-black/[0.08] bg-white text-[#0B0B0F] shadow-[0_32px_90px_rgba(0,0,0,0.22)] sm:rounded-[28px] dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-black/[0.08] bg-white px-5 py-3.5 sm:px-6 sm:py-4 dark:border-white/[0.08] dark:bg-[#111216]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-[0_6px_20px_rgba(37,99,235,0.35)]">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <p
                id="who-we-are-title"
                className="font-display text-sm font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white"
              >
                Biz Kimiz
              </p>
              <p className="text-[11px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
                Çocukluk Arkadaşları &amp; Kurucu Ortaklar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAboutModalOpen(false)}
            aria-label="Hakkımızda penceresini kapat"
            className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/[0.09] bg-black/[0.04] text-[#52525B] transition-all hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/70 dark:hover:bg-white/[0.12] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-5 sm:space-y-7 sm:p-7">
          {/* Section 1: Our Story */}
          <section>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#2563EB] uppercase dark:text-[#60A5FA]">
              Hikayemiz
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-[#0B0B0F] sm:text-[26px] dark:text-white">
              İki Çocukluk Arkadaşı Tarafından Kuruldu.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
              Biz İsmail ve Yusuf — aynı şehirde büyüyen, küçük yaşlardan beri büyük hayaller ve
              fikirler paylaşan iki lise öğrencisi ve çocukluk arkadaşıyız. Eğitim yolculuğumuz bizi
              farklı okullara götürse de teknoloji, inovasyon ve girişimcilik tutkumuz her geçen gün
              daha da güçlendi. Bu ortak vizyon bizi Comflu&apos;yu birlikte kurmaya taşıdı.
            </p>
          </section>

          {/* Section 2: Mission Callout */}
          <section className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 sm:p-5">
            <p className="text-[11px] font-bold tracking-[0.14em] text-emerald-700 uppercase dark:text-emerald-400">
              Misyonumuz
            </p>
            <p className="mt-2 text-sm font-medium leading-relaxed text-[#0B0B0F]/90 dark:text-white/90">
              Keşfet → Güven → Karşılaştır → Satın Al. Comflu, kısa videoları ve fotoğrafları
              saniyeler içinde görsel ürün keşfine dönüştürerek en iyi USD fiyatını şeffaf biçimde
              karşılaştırır.
            </p>

            {/* Core Loop Strip */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CORE_LOOP.map((step, idx) => (
                <div
                  key={step.label}
                  className="relative rounded-xl border border-emerald-500/20 bg-white/90 px-3 py-2.5 dark:bg-[#111216]/90"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                      0{idx + 1}
                    </span>
                    {idx < CORE_LOOP.length - 1 && (
                      <ArrowRight className="hidden h-3 w-3 text-emerald-600/50 sm:block dark:text-emerald-400/50" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#0B0B0F] dark:text-white">
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#52525B] dark:text-[#9CA3AF]">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Founding Team */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#52525B] uppercase dark:text-white/40">
                  Kurucu Ekip
                </p>
                <h3 className="mt-1 font-display text-lg font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
                  Kurucu Ortaklarla Tanış
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Videoda Gör, En İyi Fiyatı Yakala
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Card 1: İsmail Sargın */}
              <article className="flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-5 transition-all hover:border-black/[0.16] dark:border-white/[0.08] dark:bg-[#16181E] dark:hover:border-white/[0.16]">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB] font-display text-sm font-bold text-white">
                      İS
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-display text-base font-bold text-[#0B0B0F] dark:text-white">
                        İsmail Sargın
                      </h4>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Kurucu Ortak &amp; Baş Mühendis
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                    Comflu&apos;nun teknik mimarisi, tam kapsamlı mühendisliği ve görsel tanıma
                    altyapısını yöneterek karmaşık fikirleri hızlı, çalışan bir ürüne dönüştürür.
                  </p>
                </div>

                <div className="mt-4 border-t border-black/[0.07] pt-3.5 dark:border-white/[0.07]">
                  <a
                    href={`mailto:${ISMAIL_EMAIL}`}
                    className="ease-comflu inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-black/[0.09] bg-white px-3 py-2 text-xs font-semibold text-[#0B0B0F] transition-all hover:bg-[#0B0B0F] hover:text-white dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:hover:bg-white dark:hover:text-[#070709]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{ISMAIL_EMAIL}</span>
                  </a>
                </div>
              </article>

              {/* Card 2: Yusuf Akdiş */}
              <article className="flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-5 transition-all hover:border-black/[0.16] dark:border-white/[0.08] dark:bg-[#16181E] dark:hover:border-white/[0.16]">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B0B0F] font-display text-sm font-bold text-white dark:bg-white/10">
                      YA
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-display text-base font-bold text-[#0B0B0F] dark:text-white">
                        Yusuf Akdiş
                      </h4>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Kurucu Ortak &amp; Ürün Stratejisi
                      </p>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[13px] leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                    Ürün vizyonu, kullanıcı araştırması, iş modeli ve iş birliklerine liderlik eder;
                    gerçek alışveriş ihtiyaçlarını tespit ederek Comflu&apos;yu küresel ölçekte
                    büyütmeye odaklanır.
                  </p>
                </div>

                <div className="mt-4 border-t border-black/[0.07] pt-3.5 dark:border-white/[0.07]">
                  <a
                    href={`mailto:${YUSUF_EMAIL}`}
                    className="ease-comflu inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-black/[0.09] bg-white px-3 py-2 text-xs font-semibold text-[#0B0B0F] transition-all hover:bg-[#0B0B0F] hover:text-white dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:hover:bg-white dark:hover:text-[#070709]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{YUSUF_EMAIL}</span>
                  </a>
                </div>
              </article>
            </div>
          </section>

          {/* Closing Statement */}
          <blockquote className="rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-5 py-4 text-sm font-medium leading-relaxed text-[#0B0B0F]/85 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/80">
            Bizim için Comflu bir girişimden fazlası; birbirini tamamlayan yeteneklere ve güçlü bir
            dostluğa sahip iki genç kurucunun iddialı bir fikri gerçeğe dönüştürebileceğinin
            kanıtıdır.
          </blockquote>

          {/* Footer CTA */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-4 py-3.5 sm:flex-row sm:items-center sm:px-5 dark:border-white/[0.08] dark:bg-[#16181E]">
            <div className="flex items-center gap-2.5">
              <Tag className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p className="text-xs font-medium text-[#52525B] dark:text-[#9CA3AF]">
                Erken erişim, içerik üretici iş birlikleri veya iletişim için bize katıl.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAboutModalOpen(false);
                openWaitlistModal('Erken Erişim & İş Birliği');
              }}
              className="btn-sheen ease-comflu flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl bg-[#0B0B0F] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-[0.96] sm:w-auto dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
            >
              Erken Erişime Katıl
            </button>
          </div>

          {onOpenDocument && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.08] pt-3 text-xs text-[#52525B] dark:border-white/[0.08] dark:text-[#9CA3AF]">
              <span>Comflu · comflu.app · contact.comflu@gmail.com</span>
              <div className="flex items-center gap-3 font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                <button
                  type="button"
                  onClick={() => onOpenDocument('privacy')}
                  className="hover:text-[#2563EB] hover:underline dark:hover:text-white"
                >
                  Gizlilik Politikası
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onOpenDocument('terms')}
                  className="hover:text-[#2563EB] hover:underline dark:hover:text-white"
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
