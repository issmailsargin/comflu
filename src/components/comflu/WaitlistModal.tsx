import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CheckCircle2, Mail, Sparkles, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';

const WAITLIST_STORAGE_KEY = 'comflu_waitlist_signups_v1';

type WaitlistRole = 'Alıcı' | 'İçerik Üretici' | 'Marka / Yatırımcı';

export const WaitlistModal: React.FC = () => {
  const { state, closeWaitlistModal, pushToast } = useComflu();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WaitlistRole>('Alıcı');
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  if (!state.waitlistModal.open || typeof document === 'undefined') return null;

  const handleClose = () => {
    setError(null);
    closeWaitlistModal();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Lütfen geçerli bir e-posta adresi girin.');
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
    pushToast('Bekleme Listesine Eklendin', 'Erken erişim davetin yakında gelecek.', 'emerald');
  };

  return createPortal(
    <div className="fixed inset-0 z-[10010] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-black/65"
        onClick={handleClose}
      />

      <div className="animate-sheet-rise relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] border border-white/[0.1] bg-[#111216] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-bold tracking-wide text-white uppercase">
              {state.waitlistModal.source || 'Erken Erişim'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Bekleme listesi penceresini kapat"
            className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.05] text-white/70 transition-all hover:bg-white/[0.12] hover:text-white active:scale-[0.96]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {submittedEmail ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.02em] text-white">
                Listeye alındın
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                <span className="font-semibold text-white">{submittedEmail}</span> adresi{' '}
                <span className="font-semibold text-white">{role}</span> olarak erken erişim
                listesine kaydedildi.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedEmail(null);
                  handleClose();
                }}
                className="ease-comflu mt-6 w-full rounded-2xl bg-white py-3 text-sm font-semibold text-[#070709] transition-all hover:bg-[#3B82F6] hover:text-white active:scale-[0.97]"
              >
                Comflu&apos;ya Dön
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold tracking-[-0.03em] text-white">
                  Comflu Erken Erişimi
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3AF]">
                  iOS ve Android uygulamaları, anlık fiyat düşüş alarmları ve Creator Studio
                  özellikleri için öncelikli erişim al.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9CA3AF] uppercase">
                  Katılım profili
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Alıcı', 'İçerik Üretici', 'Marka / Yatırımcı'] as WaitlistRole[]).map(
                    (option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setRole(option)}
                        className={`ease-comflu rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all active:scale-[0.96] ${
                          role === option
                            ? 'border-white bg-white text-[#070709]'
                            : 'border-white/[0.1] bg-white/[0.04] text-white/75 hover:bg-white/[0.09]'
                        }`}
                      >
                        {option}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="waitlist-email"
                  className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9CA3AF] uppercase"
                >
                  E-posta Adresi
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    id="waitlist-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="ornek@email.com"
                    required
                    className="w-full rounded-xl border border-white/[0.1] bg-white/[0.04] py-3 pr-3.5 pl-10 text-sm text-white placeholder:text-white/35 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                {error && <p className="mt-1.5 text-xs font-medium text-rose-400">{error}</p>}
              </div>

              <button
                type="submit"
                className="btn-sheen ease-comflu flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.35)] transition-all hover:bg-[#3B82F6] active:scale-[0.97]"
              >
                Erken Erişim İste
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-center text-[11px] text-white/40">
                Spam yok. İstediğin zaman tek tıkla çıkabilirsin.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
