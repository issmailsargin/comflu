import React from 'react';
import { createPortal } from 'react-dom';
import { FileText, Mail, ShieldCheck, X } from 'lucide-react';
import { PRIVACY_POLICY_DOC, TERMS_OF_USE_DOC } from '../../data/legalTexts';

interface LegalReaderModalProps {
  activeDoc: 'privacy' | 'terms' | null;
  onSelectDoc: (doc: 'privacy' | 'terms') => void;
  onClose: () => void;
}

export const LegalReaderModal: React.FC<LegalReaderModalProps> = ({
  activeDoc,
  onSelectDoc,
  onClose,
}) => {
  if (!activeDoc || typeof document === 'undefined') return null;

  const doc = activeDoc === 'privacy' ? PRIVACY_POLICY_DOC : TERMS_OF_USE_DOC;

  return createPortal(
    <div
      className="fixed inset-0 z-[10020] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-reader-title"
    >
      <div
        className="animate-fade-in absolute inset-0 bg-black/55 dark:bg-black/70"
        onClick={onClose}
      />

      <div className="animate-modal-spring relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-black/[0.08] bg-white text-[#0B0B0F] shadow-[0_32px_90px_rgba(0,0,0,0.22)] sm:rounded-[28px] dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
        {/* Header + Tab Switch */}
        <div className="flex flex-col gap-3 border-b border-black/[0.08] px-5 py-4 sm:px-6 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/12 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
                {activeDoc === 'privacy' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
              </span>
              <div>
                <h2
                  id="legal-reader-title"
                  className="font-display text-base font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white"
                >
                  {doc.title}
                </h2>
                <p className="text-[11px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
                  {doc.lastUpdated}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Yasal belgeyi kapat"
              className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/[0.09] bg-black/[0.04] text-[#52525B] transition-all hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/70 dark:hover:bg-white/[0.12] dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-1 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <button
              type="button"
              onClick={() => onSelectDoc('privacy')}
              className={`ease-comflu h-9 rounded-lg text-xs font-semibold transition-all ${
                activeDoc === 'privacy'
                  ? 'bg-white text-[#0B0B0F] shadow-xs dark:bg-white dark:text-[#070709]'
                  : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              Gizlilik Politikası
            </button>
            <button
              type="button"
              onClick={() => onSelectDoc('terms')}
              className={`ease-comflu h-9 rounded-lg text-xs font-semibold transition-all ${
                activeDoc === 'terms'
                  ? 'bg-white text-[#0B0B0F] shadow-xs dark:bg-white dark:text-[#070709]'
                  : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              Kullanım Koşulları
            </button>
          </div>
        </div>

        {/* Scrollable Legal Copy */}
        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 pb-8 sm:px-6">
          <p className="rounded-2xl border border-black/[0.07] bg-[#F5F5F7] p-4 text-xs leading-relaxed text-[#0B0B0F]/85 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/80">
            {doc.intro}
          </p>

          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h3 className="font-display text-sm font-bold text-[#0B0B0F] dark:text-white">
                {section.heading}
              </h3>
              {section.body.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/[0.07] bg-[#F5F5F7] px-4 py-3 text-xs text-[#52525B] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#9CA3AF]">
            <span className="font-medium">Soruların veya yasal bildirimlerin için:</span>
            <a
              href={`mailto:${doc.contactEmail}`}
              className="inline-flex items-center gap-1.5 font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{doc.contactEmail}</span>
            </a>
          </div>
        </div>

        <div className="border-t border-black/[0.08] bg-[#F5F5F7] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 dark:border-white/[0.08] dark:bg-[#0B0C0F]">
          <button
            type="button"
            onClick={onClose}
            className="ease-comflu flex h-11 min-h-[44px] w-full items-center justify-center rounded-xl bg-[#0B0B0F] text-xs font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-[0.98] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
