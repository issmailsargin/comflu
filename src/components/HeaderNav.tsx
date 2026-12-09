import React from 'react';
import { Sparkles, Camera, TrendingUp, ShieldCheck, Zap, User as UserIcon, LogOut, Sliders, Upload, Film, UserCheck } from 'lucide-react';
import { UserProfile } from '../types';

interface HeaderNavProps {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  onOpenCustomScan: () => void;
  onReturnToLanding?: () => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onOpenOnboarding: () => void;
  onSignOut: () => void;
  onOpenUpload?: () => void;
  onOpenProfile?: () => void;
  onOpenStudio?: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeCategory,
  onSelectCategory,
  onOpenCustomScan,
  onReturnToLanding,
  user,
  onOpenAuth,
  onOpenOnboarding,
  onSignOut,
  onOpenUpload,
  onOpenProfile,
  onOpenStudio,
}) => {
  const [showProfileMenu, setShowProfileMenu] = React.useState(false);
  const categories = ['All', 'Tech', 'Gadgets', 'Audio', 'Fashion', 'Beauty'];

  return (
    <header className="fixed top-0 left-0 right-0 z-40 px-4 pt-3 pb-2 max-w-md mx-auto pointer-events-none flex flex-col gap-2">
      {/* Top Bar with Brand & Slogan */}
      <div className="flex items-center justify-between pointer-events-auto relative">
        <div 
          onClick={onReturnToLanding}
          className="flex items-center gap-2.5 cursor-pointer group"
          id="nav-logo-home"
          title="Ana Sayfaya Dön"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black italic text-base shadow-[0_0_15px_rgba(37,99,235,0.5)] group-hover:scale-105 transition-transform">
            V
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-white group-hover:text-blue-300 transition-colors">
                Vible Ads
              </span>
              <span className="px-1.5 py-0.2 rounded-full bg-blue-500/10 border border-blue-500/30 text-[9px] font-bold text-blue-400">
                AI Live
              </span>
            </div>
            <div className="text-[10px] text-zinc-400 tracking-wider">
              Keşfet • Karşılaştır • Kazan
            </div>
          </div>
        </div>

        {/* Right Actions: Creator Studio, Profile & Gemini Scan */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Creator Studio Action Button */}
          {onOpenStudio && (
            <button
              onClick={onOpenStudio}
              className="px-2.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600/30 to-indigo-600/30 hover:from-blue-600/40 hover:to-indigo-600/40 border border-blue-500/40 text-xs font-bold text-blue-300 flex items-center gap-1 shadow-[0_0_15px_rgba(59,130,246,0.2)] active:scale-95 transition-all"
              id="btn-nav-creator-studio"
              title="Creator Studio'ya Git"
            >
              <Film className="w-3.5 h-3.5 text-blue-400" />
              <span>Studio</span>
            </button>
          )}

          {/* User Profile Avatar / Sign In */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="w-8 h-8 rounded-full border border-white/20 overflow-hidden hover:border-blue-400 transition-all shadow-md flex items-center justify-center bg-zinc-800"
                id="btn-nav-profile-menu"
                title={user.name}
              >
                {user.image ? (
                  <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="w-4 h-4 text-zinc-300" />
                )}
              </button>

              {/* Profile Dropdown Popover (Apple Glassmorphism) */}
              {showProfileMenu && (
                <div 
                  className="absolute right-0 top-10 w-60 p-3 rounded-2xl bg-zinc-950/95 border border-white/15 shadow-[0_15px_40px_rgba(0,0,0,0.8)] backdrop-blur-2xl text-white z-50 flex flex-col gap-2"
                  onMouseLeave={() => setShowProfileMenu(false)}
                >
                  <div className="px-2 py-1.5 border-b border-white/10">
                    <div className="font-bold text-xs truncate text-white">{user.name}</div>
                    <div className="text-[10px] text-zinc-400 truncate">{user.email}</div>
                    <div className="mt-1.5 flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-[9px] font-mono font-bold">
                        ⚡ Doğrulanmış Creator
                      </span>
                    </div>
                  </div>

                  {onOpenStudio && (
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        onOpenStudio();
                      }}
                      className="w-full px-2 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-xs font-bold text-blue-300 flex items-center gap-2 transition-all text-left"
                    >
                      <Film className="w-3.5 h-3.5 text-blue-400" />
                      <span>Creator Studio & Kazanç</span>
                    </button>
                  )}

                  {onOpenProfile && (
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        onOpenProfile();
                      }}
                      className="w-full px-2 py-1.5 rounded-xl hover:bg-white/10 text-xs font-semibold text-zinc-200 flex items-center gap-2 transition-all text-left"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-zinc-300" />
                      <span>Profilim & Kaydedilenler</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onOpenOnboarding();
                    }}
                    className="w-full px-2 py-1.5 rounded-xl hover:bg-white/10 text-xs font-semibold text-zinc-200 flex items-center gap-2 transition-all text-left"
                  >
                    <Sliders className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Tercihler & İlgi Alanları</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onSignOut();
                    }}
                    className="w-full px-2 py-1.5 rounded-xl hover:bg-red-500/20 text-xs font-semibold text-red-400 flex items-center gap-2 transition-all text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Çıkış Yap</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-3 py-1.5 rounded-full bg-zinc-900/95 border border-white/20 hover:border-blue-400 text-xs font-bold text-white flex items-center gap-1.5 shadow-lg active:scale-95 transition-all"
              id="btn-nav-header-signin"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              <span>Giriş Yap</span>
            </button>
          )}

          {/* Live Gemini Vision Scan CTA */}
          <button
            onClick={onOpenCustomScan}
            className="px-3 py-1.5 rounded-full bg-zinc-900/90 border border-white/10 hover:border-blue-500/40 text-xs font-semibold text-white flex items-center gap-1.5 shadow-lg active:scale-95 transition-all group"
            id="btn-nav-gemini-scan"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_6px_#22c55e] animate-pulse" />
            <Sparkles className="w-3.5 h-3.5 text-blue-400 group-hover:rotate-12 transition-transform" />
            <span className="text-zinc-200 group-hover:text-white hidden sm:inline">
              AI Scan
            </span>
          </button>
        </div>
      </div>

      {/* Categories Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 pointer-events-auto">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => onSelectCategory(cat)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all shrink-0 ${
              activeCategory === cat
                ? 'bg-white text-black font-bold shadow-md'
                : 'bg-zinc-900/80 border border-white/10 text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
            id={`filter-pill-${cat.toLowerCase()}`}
          >
            {cat}
          </button>
        ))}
      </div>
    </header>
  );
};


