import React from 'react';

interface FooterBarProps {
  onOpenDocument: (doc: 'privacy' | 'terms') => void;
}

export const FooterBar: React.FC<FooterBarProps> = ({ onOpenDocument }) => {
  return (
    <footer className="z-30 shrink-0 border-t border-slate-100 bg-white px-4 py-1.5 text-[10px] leading-snug text-slate-500">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 text-center sm:flex-row sm:text-left">
        <p className="line-clamp-2 sm:line-clamp-1">
          Prices and stock information are for informational purposes only. Comflu does not sell
          products directly and redirects users to third-party stores.
        </p>

        <div className="flex shrink-0 items-center gap-3 font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => onOpenDocument('privacy')}
            className="transition-colors hover:text-slate-950 hover:underline"
          >
            Privacy Policy
          </button>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={() => onOpenDocument('terms')}
            className="transition-colors hover:text-slate-950 hover:underline"
          >
            Terms of Use
          </button>
        </div>
      </div>
    </footer>
  );
};
