import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Loader2, Mail, RotateCcw, X } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useLocale } from '../../context/LocaleContext';
import { ComfluLogo } from './ComfluLogo';

export const WAITLIST_EMAIL = 'contact.comflu@gmail.com';
const WEB3FORMS_ACCESS_KEY = 'f35f51de-3201-4f7d-a089-e54bb0eeaa8a';

const WAITLIST_STORAGE_KEY = 'comflu_waitlist_signups_v1';

type WaitlistRole = 'Alıcı' | 'İçerik Üretici' | 'Marka & Yatırımcı';

export const WaitlistModal: React.FC = () => {
  const { state, closeWaitlistModal, pushToast } = useComflu();
  const { t, isRTL } = useLocale();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WaitlistRole>('Alıcı');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!state.waitlistModal.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeWaitlistModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.waitlistModal.open, closeWaitlistModal]);

  if (!state.waitlistModal.open || typeof document === 'undefined') return null;

  const roleOptions: Array<{ value: WaitlistRole; label: string }> = [
    { value: 'Alıcı', label: t('roleBuyer') },
    { value: 'İçerik Üretici', label: t('roleCreator') },
    { value: 'Marka & Yatırımcı', label: t('roleBrand') },
  ];
  const selectedRoleLabel =
    roleOptions.find((opt) => opt.value === role)?.label || role;

  const emailTrimmed = email.trim().toLowerCase();
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed);

  const handleClose = () => {
    setError(null);
    closeWaitlistModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!isValidEmail) {
      setError(t('emailInvalid'));
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: 'Yeni Comflu Erken Erişim Kaydı!',
          from_name: 'Comflu Waitlist',
          email: emailTrimmed,
          profil: role,
          kaynak: 'comflu.app',
        }),
      });

      let data: { success?: boolean; message?: string } | null = null;
      try {
        data = (await response.json()) as { success?: boolean; message?: string };
      } catch {
        data = null;
      }

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || 'Web3Forms error');
      }

      // Persist confirmed submission locally as a record
      try {
        const prevRaw = localStorage.getItem(WAITLIST_STORAGE_KEY);
        const prevList = prevRaw ? JSON.parse(prevRaw) : [];
        const record = {
          email: emailTrimmed,
          profil: role,
          kaynak: 'comflu.app',
          createdAt: new Date().toISOString(),
        };
        const nextList = Array.isArray(prevList)
          ? [record, ...prevList.filter((item: { email?: string }) => item?.email !== emailTrimmed)]
          : [record];
        localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(nextList));
      } catch {
        // Ignore storage restrictions
      }

      setSubmittedEmail(emailTrimmed);
      setEmail('');
      pushToast(t('waitlistSuccessTitle'), emailTrimmed, 'emerald');
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      setError(
        isTimeout
          ? 'İstek zaman aşımına uğradı. Lütfen bağlantını kontrol edip tekrar dene.'
          : 'Gönderim sırasında bağlantı sorunu oluştu. Lütfen internet bağlantını kontrol edip tekrar dene.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('joinEarlyAccess')}
      className="fixed inset-0 z-[10010] flex items-end justify-center p-0 sm:items-center sm:p-4"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/60"
        onClick={handleClose}
      />

      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[28px] border border-black/[0.08] bg-white pb-[env(safe-area-inset-bottom)] text-[#0B0B0F] shadow-[0_28px_80px_rgba(15,23,42,0.22)] transition-colors duration-250 dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:shadow-[0_32px_90px_rgba(0,0,0,0.75)] sm:rounded-[28px]"
      >
        <div className="flex items-center justify-between border-b border-black/[0.07] px-6 py-4 dark:border-white/[0.08]">
          <ComfluLogo variant="horizontal" size="sm" withBadge subtitle={t('navEarlyAccess')} />
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('closeLabel')}
            className="ease-comflu flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-black/[0.08] bg-black/[0.04] text-[#52525B] transition-all hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.96] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/70 dark:hover:bg-white/[0.12] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {submittedEmail ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#059669]/12 text-[#059669] dark:bg-emerald-500/15 dark:text-emerald-400">
                <svg
                  className="h-7 w-7"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path className="animate-check-draw" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
                {t('waitlistSuccessTitle')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                <span className="font-semibold text-[#0B0B0F] dark:text-white">
                  {submittedEmail}
                </span>{' '}
                ·{' '}
                <span className="font-semibold text-[#0B0B0F] dark:text-white">
                  {selectedRoleLabel}
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedEmail(null);
                  handleClose();
                }}
                className="btn-sheen ease-comflu mt-6 w-full rounded-2xl bg-[#0B1226] py-3 text-sm font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
              >
                {t('waitlistReturn')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold tracking-[-0.03em] text-[#0B0B0F] dark:text-white">
                  {t('joinEarlyAccess')}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
                  {t('waitlistDesc')}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#52525B] uppercase dark:text-[#9CA3AF]">
                  {t('waitlistProfile')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {roleOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setRole(option.value)}
                      className={`ease-comflu rounded-xl border px-2 py-2 text-[11px] font-semibold transition-all active:scale-[0.96] ${
                        role === option.value
                          ? 'border-[#0B1226] bg-[#0B1226] text-white dark:border-white dark:bg-white dark:text-[#070709]'
                          : 'border-black/[0.08] bg-[#F5F5F7] text-[#52525B] hover:text-[#0B0B0F] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/75 dark:hover:bg-white/[0.09]'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="waitlist-email"
                  className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#52525B] uppercase dark:text-[#9CA3AF]"
                >
                  {t('emailAddress')}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#52525B] dark:text-white/40" />
                  <input
                    id="waitlist-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={t('emailPlaceholder')}
                    required
                    disabled={isSubmitting}
                    className="w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] py-3 pr-3.5 pl-10 text-sm text-[#0B0B0F] placeholder:text-[#71717A] focus:border-[#2563EB] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/35 dark:focus:border-[#3B82F6] dark:focus:bg-white/[0.06]"
                  />
                </div>
                {error && (
                  <div className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    <span>{error}</span>
                    <button
                      type="submit"
                      className="inline-flex shrink-0 items-center gap-1 font-semibold underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{t('retry')}</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-sheen ease-comflu flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.35)] transition-all hover:bg-[#3B82F6] active:scale-[0.96] disabled:opacity-65"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t('submitting')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('requestEarlyAccess')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-[#71717A] dark:text-white/40">
                {t('noSpam')}
              </p>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
