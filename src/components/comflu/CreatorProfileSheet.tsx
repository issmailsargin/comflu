import React from 'react';
import {
  X,
  CheckCircle2,
  UserPlus,
  UserCheck,
  Eye,
  Heart,
  Play,
  ExternalLink,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { formatCompactCount, formatUSD, getBestOffer, getTotalPrice } from '../../utils/pricing';
import { MediaImage } from './MediaImage';

export const CreatorProfileSheet: React.FC = () => {
  const {
    state,
    setActiveCreatorHandle,
    toggleFollowCreator,
    isFollowingCreator,
    setActiveVideo,
    setActiveTab,
  } = useComflu();

  const handle = state.activeCreatorHandle;
  if (!handle) return null;

  const creatorVideos = state.videos.filter((v) => v.creatorHandle === handle);
  const primaryVideo = creatorVideos[0];
  if (!primaryVideo) return null;

  const isFollowing = isFollowingCreator(handle);
  const baseFollowers = primaryVideo.creatorFollowers ?? 48500;
  const displayFollowers = baseFollowers + (isFollowing ? 1 : 0);
  const totalViews = creatorVideos.reduce((acc, v) => acc + v.viewsCount, 0);
  const totalLikes = creatorVideos.reduce((acc, v) => acc + v.likesCount, 0);
  const initialLetter = primaryVideo.creatorName.trim().charAt(0).toUpperCase() || 'C';

  return (
    <div className="animate-fade-in fixed inset-0 z-[72] flex items-end justify-center bg-slate-950/40 backdrop-blur-sm">
      <div className="fixed inset-0" onClick={() => setActiveCreatorHandle(null)} />

      <div className="animate-sheet-rise relative z-10 flex max-h-[84dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white shadow-[0_-24px_70px_rgba(15,23,42,0.18)]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-200" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <span className="font-display text-sm font-bold text-slate-950">
            Creator Profile
          </span>
          <button
            type="button"
            onClick={() => setActiveCreatorHandle(null)}
            aria-label="Close creator profile"
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
          {/* Creator Identity & Follow Action */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-950 font-display text-lg font-bold text-white shadow-sm">
                {initialLetter}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate font-display text-base font-bold text-slate-950">
                    {primaryVideo.creatorName}
                  </h2>
                  {primaryVideo.creatorVerified && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
                  )}
                </div>
                <p className="text-xs font-medium text-slate-500">{primaryVideo.creatorHandle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleFollowCreator(handle, primaryVideo.creatorName)}
              className={`flex h-11 min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-all active:scale-95 ${
                isFollowing
                  ? 'border border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200'
                  : 'bg-slate-950 text-white hover:bg-blue-600'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Follow</span>
                </>
              )}
            </button>
          </div>

          {/* Bio */}
          {primaryVideo.creatorBio && (
            <p className="text-xs leading-relaxed text-slate-600">{primaryVideo.creatorBio}</p>
          )}

          {/* Stats Strip */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 text-center">
            <div>
              <span className="block font-mono text-sm font-bold tabular-nums text-slate-950">
                {formatCompactCount(displayFollowers)}
              </span>
              <span className="text-[11px] font-medium text-slate-500">Followers</span>
            </div>
            <div className="border-x border-slate-200/80">
              <span className="block font-mono text-sm font-bold tabular-nums text-slate-950">
                {formatCompactCount(totalViews)}
              </span>
              <span className="text-[11px] font-medium text-slate-500">Views</span>
            </div>
            <div>
              <span className="block font-mono text-sm font-bold tabular-nums text-slate-950">
                {formatCompactCount(totalLikes)}
              </span>
              <span className="text-[11px] font-medium text-slate-500">Likes</span>
            </div>
          </div>

          {/* Creator's Single-Product Reels Grid */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                Shoppable Reels ({creatorVideos.length})
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {creatorVideos.map((vid) => {
                const heroProduct = vid.taggedProducts[0];
                const best = heroProduct ? getBestOffer(heroProduct.offers) : null;
                return (
                  <div
                    key={vid.id}
                    className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveVideo(vid.id);
                        setActiveTab('reels');
                        setActiveCreatorHandle(null);
                      }}
                      className="relative block aspect-[9/12] w-full overflow-hidden bg-slate-100 text-left"
                    >
                      <MediaImage
                        src={vid.posterUrl}
                        alt={vid.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] font-semibold text-white">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {formatCompactCount(vid.viewsCount)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3 w-3" />
                          {formatCompactCount(vid.likesCount)}
                        </span>
                      </div>
                      <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-sm">
                        <Play className="h-3 w-3 translate-x-px" />
                      </span>
                    </button>

                    {heroProduct && best && (
                      <div className="p-2.5">
                        <p className="line-clamp-2 text-[11px] font-bold leading-snug text-slate-950">
                          {heroProduct.name}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold tabular-nums text-emerald-600">
                            {formatUSD(getTotalPrice(best))}
                          </span>
                          <a
                            href={best.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-blue-600 hover:underline"
                          >
                            <span>{best.store}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
