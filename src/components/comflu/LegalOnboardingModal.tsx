import React, { useEffect, useState } from 'react';
import { Check, ScanLine, ShieldCheck } from 'lucide-react';
import { LEGAL_STORAGE_KEY } from '../../data/legalTexts';

interface LegalOnboardingModalProps {
  onOpenDocument: (doc: 'privacy' | 'terms') => void;
}

export const LegalOnboardingModal: React.FC<LegalOnboardingModalProps> = ({ onOpenDocument }) => {
  const [accepted, setAccepted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LEGAL_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [checked, setChecked] = useState(false);

  // Block Escape key dismissal while modal is mandatory
  useEffect(() => {
    if (accepted) return;
    const blockEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', blockEscape, true);
    return () => window.removeEventListener('keydown', blockEscape, true);
  }, [accepted]);

  if (accepted) return null;

  const handleAccept = () => {
    if (!checked) return;
    try {
      localStorage.setItem(LEGAL_STORAGE_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setAccepted(true);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-onboarding-title"
    >
      <div className="animate-card-enter relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_32px_90px_rgba(15,23,42,0.28)]">
        {/* Header */}
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
              <ScanLine className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="legal-onboarding-title"
                className="font-display text-base font-bold tracking-tight text-slate-950"
              >
                Welcome to Comflu
              </h2>
              <p className="text-xs font-medium text-slate-500">Find What You See</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-slate-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p>
              Comflu helps you identify products from videos, photos, and links and compare live
              prices across third-party stores. Prices and stock information are for informational
              purposes only. Comflu does not sell products directly and redirects users to
              third-party stores.
            </p>
          </div>

          {/* Required Agreement Checkbox */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-start gap-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                aria-labelledby="legal-checkbox-label"
                onClick={() => setChecked((prev) => !prev)}
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                  checked
                    ? 'border-slate-950 bg-slate-950 text-white'
                    : 'border-slate-300 bg-white hover:border-slate-500'
                }`}
              >
                {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              </button>

              <div id="legal-checkbox-label" className="text-xs leading-relaxed text-slate-700">
                <span
                  onClick={() => setChecked((prev) => !prev)}
                  className="cursor-pointer select-none"
                >
                  I have read and agree to the{' '}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenDocument('privacy')}
                  className="font-semibold text-blue-600 underline decoration-blue-600/40 underline-offset-2 hover:text-blue-700"
                >
                  Privacy Policy
                </button>
                <span
                  onClick={() => setChecked((prev) => !prev)}
                  className="cursor-pointer select-none"
                >
                  {' '}
                  and{' '}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenDocument('terms')}
                  className="font-semibold text-blue-600 underline decoration-blue-600/40 underline-offset-2 hover:text-blue-700"
                >
                  Terms of Use
                </button>
                <span>.</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!checked}
            onClick={handleAccept}
            className="flex h-12 min-h-[44px] w-full items-center justify-center rounded-2xl bg-slate-950 px-5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
          >
            Accept &amp; Continue
          </button>
        </div>
      </div>
    </div>
  );
};
