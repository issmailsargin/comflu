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
        className="animate-fade-in absolute inset-0 bg-black/65"
        onClick={onClose}
      />

      <div className="animate-sheet-rise relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-white/[0.1] bg-[#111216] text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]">
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" />

        {/* Header + Tab Switch */}
        <div className="flex flex-col gap-3 border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/20 text-[#60A5FA]">
                {activeDoc === 'privacy' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
              </span>
              <div>
                <h2
                  id="legal-reader-title"
                  className="font-display text-base font-bold tracking-[-0.02em] text-white"
                >
                  {doc.title}
                </h2>
                <p className="text-[11px] font-medium text-[#9CA3AF]">{doc.lastUpdated}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Yasal belgeyi kapat"
              className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.05] text-white/70 transition-all hover:bg-white/[0.12] hover:text-white active:scale-[0.96]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => onSelectDoc('privacy')}
              className={`ease-comflu h-9 rounded-lg text-xs font-semibold transition-all ${
                activeDoc === 'privacy'
                  ? 'bg-white text-[#070709] shadow-xs'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Gizlilik Politikası
            </button>
            <button
              type="button"
              onClick={() => onSelectDoc('terms')}
              className={`ease-comflu h-9 rounded-lg text-xs font-semibold transition-all ${
                activeDoc === 'terms'
                  ? 'bg-white text-[#070709] shadow-xs'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Kullanım Koşulları
            </button>
          </div>
        </div>

        {/* Scrollable Legal Copy */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <p className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-xs leading-relaxed text-white/80">
            {doc.intro}
          </p>

          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h3 className="font-display text-sm font-bold text-white">{section.heading}</h3>
              {section.body.map((paragraph, idx) => (
                <p key={idx} className="text-xs leading-relaxed text-[#9CA3AF]">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-xs text-[#9CA3AF]">
            <span className="font-medium">Soruların veya yasal bildirimlerin için:</span>
            <a
              href={`mailto:${doc.contactEmail}`}
              className="inline-flex items-center gap-1.5 font-semibold text-[#60A5FA] hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{doc.contactEmail}</span>
            </a>
          </div>
        </div>

        <div className="border-t border-white/[0.08] bg-[#0B0C0F] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="ease-comflu flex h-11 min-h-[44px] w-full items-center justify-center rounded-xl bg-white text-xs font-semibold text-[#070709] transition-all hover:bg-[#3B82F6] hover:text-white active:scale-[0.98]"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
