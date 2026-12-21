import React from 'react';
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
  if (!activeDoc) return null;

  const doc = activeDoc === 'privacy' ? PRIVACY_POLICY_DOC : TERMS_OF_USE_DOC;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-reader-title"
    >
      <div
        className="animate-fade-in absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="animate-sheet-rise relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-[0_32px_90px_rgba(15,23,42,0.28)] sm:rounded-3xl">
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden" />

        {/* Header + Tab Switch */}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white">
                {activeDoc === 'privacy' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
              </span>
              <div>
                <h2
                  id="legal-reader-title"
                  className="font-display text-base font-bold tracking-tight text-slate-950"
                >
                  {doc.title}
                </h2>
                <p className="text-[11px] font-medium text-slate-500">{doc.lastUpdated}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close legal document"
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onSelectDoc('privacy')}
              className={`h-9 rounded-lg text-xs font-semibold transition-all ${
                activeDoc === 'privacy'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onSelectDoc('terms')}
              className={`h-9 rounded-lg text-xs font-semibold transition-all ${
                activeDoc === 'terms'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Terms of Use
            </button>
          </div>
        </div>

        {/* Scrollable Legal Copy */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <p className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-4 text-xs leading-relaxed text-slate-700">
            {doc.intro}
          </p>

          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h3 className="font-display text-sm font-bold text-slate-950">{section.heading}</h3>
              {section.body.map((paragraph, idx) => (
                <p key={idx} className="text-xs leading-relaxed text-slate-600">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <span className="font-medium">Questions or legal inquiries?</span>
            <a
              href={`mailto:${doc.contactEmail}`}
              className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{doc.contactEmail}</span>
            </a>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 min-h-[44px] w-full items-center justify-center rounded-xl bg-slate-950 text-xs font-semibold text-white transition-all hover:bg-blue-600 active:scale-[0.99]"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
};
