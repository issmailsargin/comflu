import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  ArrowRight, 
  Lock,
  Loader2
} from 'lucide-react';
import { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile, isNewUser: boolean) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = () => {
    setIsLoading(true);
    // Direct Google OAuth 2.0 redirection via backend auth route
    window.location.href = '/api/auth/signin/google?callbackUrl=' + encodeURIComponent('/#/studio');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-xl"
        />

        {/* Modal Window (Apple Glassmorphism) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-md p-6 sm:p-8 rounded-[36px] bg-gradient-to-b from-zinc-900/90 via-zinc-950/95 to-black border border-white/15 shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_50px_rgba(59,130,246,0.15)] backdrop-blur-2xl text-white overflow-hidden"
        >
          {/* Ambient Top Glow */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-24 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-zinc-400 hover:text-white flex items-center justify-center transition-all"
            id="btn-close-auth-modal"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Brand Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-black italic text-xl shadow-[0_0_25px_rgba(37,99,235,0.6)] mb-3">
              V
            </div>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Vible Ads'e Giriş Yap
            </h2>
            <p className="text-xs text-zinc-400 mt-1 max-w-xs">
              AI Destekli Video Ticaret & Creator Studio. Gerçek Google hesabınızla tek tıkla bağlanın.
            </p>
          </div>

          {/* Primary Google OAuth Button */}
          <div className="flex flex-col gap-3">
            <button
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-zinc-100 active:scale-[0.98] text-black font-extrabold text-sm flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(255,255,255,0.15)] transition-all group disabled:opacity-50"
              id="btn-google-oauth-signin"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              ) : (
                /* Google G Logo SVG */
                <svg className="w-5 h-5" viewBox="0 0 24 24">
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
              )}
              <span>
                {isLoading 
                  ? 'Google\'a Yönlendiriliyor...' 
                  : 'Google ile Giriş Yap'}
              </span>
              <ArrowRight className="w-4 h-4 text-black group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Trust Badge */}
          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-zinc-500">
            <Lock className="w-3.5 h-3.5 text-green-400" />
            <span>Google OAuth 2.0 Güvenli Doğrulama</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
