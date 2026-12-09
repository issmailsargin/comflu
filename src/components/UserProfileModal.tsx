import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User as UserIcon, 
  CheckCircle2, 
  Heart, 
  Bookmark, 
  Film, 
  Sparkles, 
  X, 
  ExternalLink, 
  ShoppingBag, 
  Upload, 
  TrendingUp, 
  Award, 
  Share2, 
  UserPlus, 
  UserCheck,
  Play,
  Eye,
  MousePointerClick,
  MessageCircle,
  BarChart3,
  Flame,
  ArrowUpRight
} from 'lucide-react';
import { UserProfile, ReelItem } from '../types';
import { getMarketplaceLinks } from '../utils/marketplaceUrls';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUser?: {
    name: string;
    handle: string;
    avatar: string;
    verified?: boolean;
    bio?: string;
    followersCount?: number;
    followingCount?: number;
    totalLikes?: number;
  } | null;
  currentUser: UserProfile | null;
  reels: ReelItem[];
  onSelectReel: (reel: ReelItem) => void;
  onOpenUpload: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  targetUser,
  currentUser,
  reels,
  onSelectReel,
  onOpenUpload,
}) => {
  const [activeTab, setActiveTab] = useState<'videos' | 'analytics' | 'liked' | 'saved'>('videos');
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [followersOffset, setFollowersOffset] = useState<number>(0);

  if (!isOpen) return null;

  // Determine displayed user data
  const displayName = targetUser?.name || currentUser?.name || 'Comflu Creator';
  const displayHandle = targetUser?.handle || (currentUser?.email ? `@${currentUser.email.split('@')[0]}` : '@comflu_member');
  const displayAvatar = targetUser?.avatar || currentUser?.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80';
  const isVerified = targetUser?.verified ?? true;
  const initialFollowers = targetUser?.followersCount ?? 14200;
  const followingCount = targetUser?.followingCount ?? 340;
  const bio = targetUser?.bio || 'Comflu AI ile videoları tarayın, en ucuz fiyatı bulun ve komisyon kazanın 🚀✨';

  // Filter reels created by or associated with this profile
  const userVideos = reels.filter((r) => 
    r.creatorHandle?.toLowerCase() === displayHandle.toLowerCase() || 
    r.creatorName?.toLowerCase() === displayName.toLowerCase()
  );
  // Fallback: If no direct match, show sample reels so the grid is visually rich and interactive
  const displayedUserVideos = userVideos.length > 0 ? userVideos : reels.slice(0, 4);
  const likedVideos = reels.filter((r) => r.isLiked);
  const savedVideos = reels.filter((r) => r.isBookmarked);

  // Compute Total Analytics for this Creator's Videos
  const totalViews = displayedUserVideos.reduce((acc, r) => acc + (r.viewsCount || 42000), 0);
  const totalLikes = displayedUserVideos.reduce((acc, r) => acc + (r.likesCount || 1200), 0);
  const totalComments = displayedUserVideos.reduce((acc, r) => acc + (r.commentsCount || 180), 0);
  const totalClicks = displayedUserVideos.reduce((acc, r) => acc + (r.clicksCount || 850), 0);
  const clickThroughRate = totalViews > 0 ? ((totalClicks / totalViews) * 100).toFixed(1) : '2.8';

  const toggleFollow = () => {
    if (isFollowing) {
      setIsFollowing(false);
      setFollowersOffset((prev) => prev - 1);
    } else {
      setIsFollowing(true);
      setFollowersOffset((prev) => prev + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-2xl overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: 'spring', stiffness: 350, damping: 28 }}
        className="relative w-full max-w-2xl bg-zinc-950/95 border border-white/15 rounded-3xl p-5 sm:p-7 shadow-[0_25px_80px_rgba(0,0,0,0.9)] text-white overflow-hidden my-auto"
        id="user-profile-modal"
      >
        {/* Ambient Glows */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-64 h-64 bg-blue-600/20 rounded-full blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 w-64 h-64 bg-indigo-600/15 rounded-full blur-[90px]" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition-colors z-20"
          id="btn-close-profile-modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Profile Header (Apple Glassmorphism) */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-6 border-b border-white/10">
          {/* Avatar with Verified Ring */}
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1 bg-gradient-to-tr from-blue-500 via-indigo-500 to-cyan-400 shrink-0 shadow-[0_0_20px_rgba(59,130,246,0.4)]">
            <img
              src={displayAvatar}
              alt={displayName}
              className="w-full h-full rounded-full object-cover bg-neutral-800"
              referrerPolicy="no-referrer"
            />
            {isVerified && (
              <div className="absolute bottom-0 right-0 p-1 bg-blue-600 rounded-full border-2 border-zinc-950 text-white shadow-md">
                <CheckCircle2 className="w-4 h-4 fill-blue-500 text-white" />
              </div>
            )}
          </div>

          {/* User Bio & Actions */}
          <div className="flex-1 text-center sm:text-left min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
              <div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h3 className="text-xl font-bold text-white tracking-tight">{displayName}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-bold border border-blue-500/30">
                    Creator Pro
                  </span>
                </div>
                <div className="text-xs text-zinc-400 font-mono mt-0.5">{displayHandle}</div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-center sm:justify-end gap-2">
                <button
                  onClick={toggleFollow}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-md active:scale-95 ${
                    isFollowing
                      ? 'bg-zinc-800 border border-white/20 text-zinc-200 hover:bg-zinc-700'
                      : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                  id="btn-profile-follow"
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                      <span>Takip Ediliyor</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5 text-black" />
                      <span>Takip Et</span>
                    </>
                  )}
                </button>

                <button
                  onClick={onOpenUpload}
                  className="px-3.5 py-2 rounded-full bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
                  id="btn-profile-upload-video"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Video Yükle</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed max-w-lg mb-4">
              {bio}
            </p>

            {/* Profile Followers / Likes Stats */}
            <div className="grid grid-cols-4 gap-2 pt-3 border-t border-white/5 text-center">
              <div className="p-2 rounded-xl bg-white/[0.03]">
                <div className="text-sm font-bold text-white">
                  {(initialFollowers + followersOffset).toLocaleString('tr-TR')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">Takipçi</div>
              </div>

              <div className="p-2 rounded-xl bg-white/[0.03]">
                <div className="text-sm font-bold text-white">
                  {followingCount.toLocaleString('tr-TR')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">Takip Edilen</div>
              </div>

              <div className="p-2 rounded-xl bg-white/[0.03]">
                <div className="text-sm font-bold text-rose-400">
                  {totalLikes.toLocaleString('tr-TR')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">Toplam Beğeni</div>
              </div>

              <div className="p-2 rounded-xl bg-white/[0.03]">
                <div className="text-sm font-bold text-emerald-400">
                  {totalClicks.toLocaleString('tr-TR')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">Ürün Tıklaması</div>
              </div>
            </div>
          </div>
        </div>

        {/* TABS SELECTOR */}
        <div className="flex p-1 rounded-2xl bg-zinc-900/80 border border-white/10 my-4">
          <button
            onClick={() => setActiveTab('videos')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'videos'
                ? 'bg-zinc-800 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            id="tab-profile-videos"
          >
            <Film className="w-3.5 h-3.5 text-blue-400" />
            <span>Videolar ({displayedUserVideos.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'analytics'
                ? 'bg-zinc-800 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            id="tab-profile-analytics"
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Analitik Paneli</span>
          </button>

          <button
            onClick={() => setActiveTab('liked')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'liked'
                ? 'bg-zinc-800 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            id="tab-profile-liked"
          >
            <Heart className="w-3.5 h-3.5 text-rose-400" />
            <span>Beğenilenler ({likedVideos.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'saved'
                ? 'bg-zinc-800 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            id="tab-profile-saved"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-400" />
            <span>İstek Listesi</span>
          </button>
        </div>

        {/* TAB CONTENTS */}
        <div className="max-h-[40vh] overflow-y-auto pr-1 no-scrollbar">
          {/* 1. INSTAGRAM GRID VIDEOS TAB */}
          {activeTab === 'videos' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {displayedUserVideos.map((reel) => (
                <div
                  key={reel.id}
                  onClick={() => {
                    onSelectReel(reel);
                    onClose();
                  }}
                  className="group relative aspect-[9/14] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 cursor-pointer hover:border-blue-500/50 transition-all shadow-md"
                >
                  <img
                    src={reel.posterUrl || reel.product.thumbnailUrl}
                    alt={reel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/20" />

                  {/* Play hover effect */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                    <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                      <Play className="w-5 h-5 fill-white translate-x-0.5" />
                    </div>
                  </div>

                  {/* Top Analytics Badge */}
                  <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[9px] font-bold text-emerald-400 flex items-center gap-1">
                    <Eye className="w-2.5 h-2.5" />
                    <span>{(reel.viewsCount || 34200).toLocaleString('tr-TR')}</span>
                  </div>

                  {/* Bottom Meta & Analytics Card */}
                  <div className="absolute bottom-2 left-2 right-2 text-left">
                    <div className="text-[11px] font-bold text-white truncate drop-shadow-sm">
                      {reel.product.productName}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-300 mt-1 pt-1 border-t border-white/10">
                      <span className="flex items-center gap-1 text-rose-400 font-semibold">
                        <Heart className="w-2.5 h-2.5 fill-rose-500" />
                        {reel.likesCount.toLocaleString('tr-TR')}
                      </span>
                      <span className="flex items-center gap-1 text-blue-400 font-semibold">
                        <MessageCircle className="w-2.5 h-2.5" />
                        {reel.commentsCount || 0}
                      </span>
                      <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                        <MousePointerClick className="w-2.5 h-2.5" />
                        {reel.clicksCount || 320}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 2. ANALYTICS PANEL TAB (Views, Likes, Comments, AI Product Clicks) */}
          {activeTab === 'analytics' && (
            <div className="space-y-4">
              {/* Aggregate KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
                    <span>İzlenme (Views)</span>
                    <Eye className="w-3.5 h-3.5 text-blue-400" />
                  </div>
                  <div className="text-lg font-bold text-white">{totalViews.toLocaleString('tr-TR')}</div>
                  <div className="text-[10px] text-emerald-400 font-medium mt-0.5">↑ %14.2 bu hafta</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
                    <span>Beğeniler (Likes)</span>
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                  </div>
                  <div className="text-lg font-bold text-rose-400">{totalLikes.toLocaleString('tr-TR')}</div>
                  <div className="text-[10px] text-zinc-400 mt-0.5">Etkileşim oranı: %4.8</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
                    <span>Yorumlar (Comments)</span>
                    <MessageCircle className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <div className="text-lg font-bold text-white">{totalComments.toLocaleString('tr-TR')}</div>
                  <div className="text-[10px] text-emerald-400 font-medium mt-0.5">Aktif Topluluk</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/30">
                  <div className="flex items-center justify-between text-blue-300 text-xs mb-1">
                    <span>AI Kart Tıklama</span>
                    <MousePointerClick className="w-3.5 h-3.5 text-blue-400" />
                  </div>
                  <div className="text-lg font-bold text-blue-300">{totalClicks.toLocaleString('tr-TR')}</div>
                  <div className="text-[10px] text-emerald-300 font-bold mt-0.5">CTR: %{clickThroughRate}</div>
                </div>
              </div>

              {/* Detailed Breakdown per Video */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-1">
                  Video Başına Performans Raporu
                </div>
                {displayedUserVideos.map((reel) => {
                  const views = reel.viewsCount || 38400;
                  const likes = reel.likesCount || 1420;
                  const comments = reel.commentsCount || 0;
                  const clicks = reel.clicksCount || 820;
                  const ctr = ((clicks / views) * 100).toFixed(1);

                  return (
                    <div
                      key={reel.id}
                      className="p-3 rounded-2xl bg-zinc-900/60 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-white/20 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={reel.posterUrl || reel.product.thumbnailUrl}
                          alt={reel.title}
                          className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate">{reel.product.productName}</h4>
                          <span className="text-[10px] text-zinc-400 truncate block">{reel.title}</span>
                        </div>
                      </div>

                      {/* Video Analytics Grid */}
                      <div className="grid grid-cols-4 gap-2 text-center shrink-0 border-t sm:border-t-0 sm:border-l border-white/10 pt-2 sm:pt-0 sm:pl-3">
                        <div>
                          <div className="text-xs font-bold text-white">{views.toLocaleString('tr-TR')}</div>
                          <div className="text-[9px] text-zinc-400">İzlenme</div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-rose-400">{likes.toLocaleString('tr-TR')}</div>
                          <div className="text-[9px] text-zinc-400">Beğeni</div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-indigo-300">{comments}</div>
                          <div className="text-[9px] text-zinc-400">Yorum</div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-emerald-400">{clicks}</div>
                          <div className="text-[9px] text-emerald-300 font-bold">%{ctr} CTR</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. LIKED VIDEOS TAB */}
          {activeTab === 'liked' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {likedVideos.length > 0 ? (
                likedVideos.map((reel) => (
                  <div
                    key={reel.id}
                    onClick={() => {
                      onSelectReel(reel);
                      onClose();
                    }}
                    className="group relative aspect-[9/14] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 cursor-pointer hover:border-rose-500/50 transition-all shadow-md"
                  >
                    <img
                      src={reel.posterUrl || reel.product.thumbnailUrl}
                      alt={reel.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                    <div className="absolute bottom-2 left-2 right-2">
                      <div className="text-[11px] font-bold text-white truncate drop-shadow-sm">
                        {reel.product.productName}
                      </div>
                      <div className="text-[10px] text-rose-400 font-semibold flex items-center gap-1 mt-0.5">
                        <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                        Beğenildi
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full py-12 text-center text-zinc-400 text-xs">
                  Henüz beğenilen video bulunmuyor. Keşfet akışındaki videolara çift tıklayarak beğenebilirsiniz!
                </div>
              )}
            </div>
          )}

          {/* 4. SAVED PRODUCTS (WISHLIST) */}
          {activeTab === 'saved' && (
            <div className="space-y-2.5">
              {savedVideos.length > 0 ? (
                savedVideos.map((reel) => {
                  const links = getMarketplaceLinks(reel.product.productName);
                  return (
                    <div
                      key={reel.id}
                      className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/20 transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={reel.product.thumbnailUrl}
                          alt={reel.product.productName}
                          className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <h5 className="text-xs font-bold text-white truncate">{reel.product.productName}</h5>
                          <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-0.5">
                            <span className="text-emerald-400 font-bold">
                              En Ucuz: ₺{reel.product.vendors[0]?.price.toLocaleString('tr-TR')}
                            </span>
                            <span>•</span>
                            <span>Değer Skoru: {reel.product.valueScore}/10</span>
                          </div>
                        </div>
                      </div>

                      {/* 1-Click Guaranteed Marketplace Search Buttons */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={links.trendyol}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 text-[10px] font-bold flex items-center gap-1 border border-orange-500/30 transition-colors"
                        >
                          <span>Trendyol</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                        <a
                          href={links.amazon}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 text-[10px] font-bold flex items-center gap-1 border border-amber-500/30 transition-colors"
                        >
                          <span>Amazon TR</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-zinc-400 text-xs">
                  Henüz kaydedilen ürün yok. Videolardaki yer imi simgesine basarak istek listenize ekleyebilirsiniz.
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
