'use client';

import React from 'react';
import { useSession, signOut as nextAuthSignOut } from 'next-auth/react';
import { LogOut, User as UserIcon, Loader2 } from 'lucide-react';

interface LoginButtonProps {
  className?: string;
  callbackUrl?: string;
  onSuccess?: () => void;
}

export const LoginButton: React.FC<LoginButtonProps> = ({
  className = '',
  callbackUrl = '/#/studio',
}) => {
  const { data: session, status } = useSession();
  const isLoading = status === 'loading';

  const handleGoogleSignIn = () => {
    window.location.href = `/api/auth/signin/google?callbackUrl=${encodeURIComponent(callbackUrl)}`;
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
      await nextAuthSignOut({ callbackUrl: '/' });
    } catch {
      window.location.href = '/';
    }
  };

  if (isLoading) {
    return (
      <button
        disabled
        className={`px-4 py-2 rounded-full bg-zinc-900/80 border border-white/15 text-xs font-semibold text-zinc-400 flex items-center gap-2 cursor-wait ${className}`}
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
        <span>Giriş Kontrol Ediliyor...</span>
      </button>
    );
  }

  // Giriş Yapılmış Durum (Gerçek Google Kullanıcı Bilgisi)
  if (session?.user) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-zinc-900/90 border border-white/15 shadow-md backdrop-blur-xl">
          {session.user.image ? (
            <img
              src={session.user.image}
              alt={session.user.name || 'User Avatar'}
              className="w-7 h-7 rounded-full object-cover border border-blue-400/60 shadow-[0_0_10px_rgba(59,130,246,0.3)]"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <UserIcon className="w-3.5 h-3.5" />
            </div>
          )}

          <div className="flex flex-col text-left">
            <span className="text-xs font-bold text-white max-w-[120px] truncate">
              {session.user.name || 'Creator'}
            </span>
            <span className="text-[9px] text-emerald-400 font-mono font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Doğrulandı
            </span>
          </div>

          <button
            onClick={handleSignOut}
            title="Çıkış Yap"
            className="ml-1.5 p-1.5 rounded-full bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors"
            id="btn-signout-header"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Giriş Yapılmamış Durum (Gerçek Google OAuth Butonu)
  return (
    <button
      onClick={handleGoogleSignIn}
      className={`px-4 py-2 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_30px_rgba(37,99,235,0.6)] active:scale-95 transition-all duration-200 group ${className}`}
      id="btn-google-oauth-signin"
    >
      <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center shrink-0 p-0.5">
        <svg className="w-full h-full" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
          />
        </svg>
      </div>
      <span className="tracking-wide">Google ile Giriş Yap</span>
    </button>
  );
};

export default LoginButton;
