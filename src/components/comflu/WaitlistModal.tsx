import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, Sparkles, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

const WAITLIST_STORAGE_KEY = 'comflu_waitlist_signups_v1';

type WaitlistRole = 'Shopper' | 'Creator' | 'Brand / Investor';

export const WaitlistModal: React.FC = () => {
  const { state, closeWaitlistModal, pushToast } = useComflu();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WaitlistRole>('Shopper');
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  if (!state.waitlistModal.open) return null;

  const handleClose = () => {
    setError(null);
    closeWaitlistModal();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Please enter a valid email address.');
      return;
    }

    try {
      const prevRaw = localStorage.getItem(WAITLIST_STORAGE_KEY);
      const prevList = prevRaw ? JSON.parse(prevRaw) : [];
      const nextList = Array.isArray(prevList)
        ? [
            {
              email: cleaned,
              role,
              source: state.waitlistModal.source,
              createdAt: new Date().toISOString(),
            },
            ...prevList.filter((item: any) => item?.email !== cleaned),
          ]
        : [];
      localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage restrictions
    }

    setError(null);
    setSubmittedEmail(cleaned);
    setEmail('');
    pushToast('You’re on the Waitlist', 'We’ll send your early access invite soon.', 'emerald');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
        onClick={handleClose}
      />

      <div className="animate-sheet-rise relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] border border-slate-200/80 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_32px_90px_rgba(15,23,42,0.22)] sm:rounded-[28px]">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-bold tracking-wide text-slate-900 uppercase">
              {state.waitlistModal.source || 'Early Access'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close waitlist modal"
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {submittedEmail ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-[var(--font-display)] text-xl font-bold text-slate-950">
                You’re on the list
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                We reserved early access for{' '}
                <span className="font-semibold text-slate-950">{submittedEmail}</span> as a{' '}
                <span className="font-semibold text-slate-950">{role}</span>. We’ll reach out as
                mobile apps & creator payouts roll out.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedEmail(null);
                  handleClose();
                }}
                className="mt-6 w-full rounded-2xl bg-slate-950 py-3 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98]"
              >
                Back to Comflu
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h3 className="font-[var(--font-display)] text-xl font-bold tracking-tight text-slate-950">
                  Get Priority Access to Comflu
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  Unlock iOS & Android apps, instant price-drop alerts, and Creator Studio revenue
                  sharing as we launch globally.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  I’m joining as a
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Shopper', 'Creator', 'Brand / Investor'] as WaitlistRole[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setRole(option)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                        role === option
                          ? 'border-slate-950 bg-slate-950 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="waitlist-email"
                  className="mb-1.5 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase"
                >
                  Work or Personal Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="waitlist-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="you@company.com"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-3.5 pl-10 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:bg-white focus:outline-none"
                  />
                </div>
                {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-[0.98]"
              >
                Request Early Access
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-center text-[11px] text-slate-400">
                No spam. Unsubscribe anytime with one click.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
