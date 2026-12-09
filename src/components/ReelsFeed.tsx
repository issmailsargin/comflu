import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Bookmark, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  Sparkles, 
  Scan, 
  Disc3, 
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Camera,
  Layers,
  ArrowRight,
  Maximize2,
  Plus,
  Check,
  Upload
} from 'lucide-react';
import { ReelItem, DynamicIslandMode } from '../types';
import { AppleProductCard } from './AppleProductCard';

interface ReelsFeedProps {
  reels: ReelItem[];
  onOpenComments: (reel: ReelItem) => void;
  onOpenCustomScan: () => void;
  onActiveReelChange?: (reel: ReelItem) => void;
  onOpenUserProfile?: (creator: { name: string; handle: string; avatar: string; verified?: boolean }) => void;
  onOpenUpload?: () => void;
}

export const ReelsFeed: React.FC<ReelsFeedProps> = ({
  reels,
  onOpenComments,
  onOpenCustomScan,
  onActiveReelChange,
  onOpenUserProfile,
  onOpenUpload,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [dynamicIslandMode, setDynamicIslandMode] = useState<DynamicIslandMode>('pill');
  const [likedReels, setLikedReels] = useState<Record<string, boolean>>({});
  const [bookmarkedReels, setBookmarkedReels] = useState<Record<string, boolean>>({});
  const [followedCreators, setFollowedCreators] = useState<Record<string, boolean>>({});
  const [heartAnimations, setHeartAnimations] = useState<{ id: number; x: number; y: number }[]>([]);
  const [videoProgress, setVideoProgress] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const activeReel = reels[activeIndex] || reels[0];

  // Auto-play active reel & pause others safely
  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (video) {
        if (index === activeIndex) {
          try {
            video.currentTime = 0;
            const playPromise = video.play();
            if (playPromise !== undefined) {
              playPromise.catch(() => {
                // Autoplay blocked without mute
                setIsMuted(true);
                video.muted = true;
                video.play().catch(() => {});
              });
            }
          } catch {
            // Ignore synchronous playback errors
          }
        } else {
          try {
            video.pause();
          } catch {}
        }
      }
    });
    // Reset scanner and mode on slide change
    setIsScanning(false);
    setDynamicIslandMode('pill');
    if (activeReel) {
      fetch(`/api/reels/${activeReel.id}/view`, { method: 'POST' }).catch(() => {});
      if (onActiveReelChange) {
        onActiveReelChange(activeReel);
      }
    }
  }, [activeIndex, activeReel]);

  // Handle Snap Scroll via IntersectionObserver
  const handleScroll = () => {
    if (!containerRef.current) return;
    const scrollPos = containerRef.current.scrollTop;
    const height = containerRef.current.clientHeight;
    const newIndex = Math.round(scrollPos / height);
    if (newIndex !== activeIndex && newIndex >= 0 && newIndex < reels.length) {
      setActiveIndex(newIndex);
    }
  };

  const handleTimeUpdate = (index: number) => {
    if (index !== activeIndex) return;
    const video = videoRefs.current[index];
    if (video && video.duration) {
      setVideoProgress((video.currentTime / video.duration) * 100);
    }
  };

  const togglePlay = () => {
    const video = videoRefs.current[activeIndex];
    if (video) {
      if (video.paused) {
        video.play();
        setIsPlaying(true);
      } else {
        video.pause();
        setIsPlaying(false);
      }
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    videoRefs.current.forEach((video) => {
      if (video) video.muted = newMuted;
    });
  };

  // Double tap to like
  const handleDoubleTap = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newId = Date.now();
    setHeartAnimations((prev) => [...prev, { id: newId, x, y }]);
    setTimeout(() => {
      setHeartAnimations((prev) => prev.filter((h) => h.id !== newId));
    }, 900);

    setLikedReels((prev) => ({ ...prev, [activeReel.id]: true }));
    fetch(`/api/reels/${activeReel.id}/like`, { method: 'POST' }).catch(() => {});
  };

  const toggleLike = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLikedReels((prev) => ({ ...prev, [id]: !prev[id] }));
    fetch(`/api/reels/${id}/like`, { method: 'POST' }).catch(() => {});
  };

  const toggleBookmark = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setBookmarkedReels((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const triggerScanAnimation = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setDynamicIslandMode('expanded');
    }, 1800);
  };

  const scrollToNext = () => {
    if (activeIndex < reels.length - 1 && containerRef.current) {
      containerRef.current.scrollTo({
        top: (activeIndex + 1) * containerRef.current.clientHeight,
        behavior: 'smooth',
      });
    }
  };

  const scrollToPrev = () => {
    if (activeIndex > 0 && containerRef.current) {
      containerRef.current.scrollTo({
        top: (activeIndex - 1) * containerRef.current.clientHeight,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className="relative w-full h-[100dvh] max-w-md mx-auto bg-black overflow-hidden flex flex-col select-none">
      {/* SNAP-SCROLL REELS CONTAINER */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar relative"
        id="reels-scroll-container"
      >
        {reels.map((reel, index) => {
          const isCurrent = index === activeIndex;
          const isLiked = likedReels[reel.id] ?? reel.isLiked;
          const isBookmarked = bookmarkedReels[reel.id] ?? reel.isBookmarked;

          return (
            <div
              key={reel.id}
              className="relative w-full h-[100dvh] snap-start snap-always shrink-0 flex items-center justify-center bg-neutral-950 overflow-hidden"
              onDoubleClick={handleDoubleTap}
              onClick={togglePlay}
              id={`reel-item-${reel.id}`}
            >
              {/* VIDEO ELEMENT / BACKDROP */}
              {!failedVideos[reel.id] ? (
                <video
                  ref={(el) => (videoRefs.current[index] = el)}
                  src={reel.videoUrl}
                  poster={reel.posterUrl}
                  loop
                  playsInline
                  muted={isMuted}
                  onError={(e) => {
                    e.preventDefault();
                    setFailedVideos((prev) => ({ ...prev, [reel.id]: true }));
                  }}
                  onTimeUpdate={() => handleTimeUpdate(index)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full relative overflow-hidden bg-neutral-950 flex items-center justify-center">
                  <img
                    src={reel.posterUrl}
                    alt={reel.title}
                    className="w-full h-full object-cover opacity-90 scale-105 transition-transform duration-1000"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/85 pointer-events-none" />
                </div>
              )}

              {/* DARK VIGNETTE GRADIENTS FOR OPTICAL READABILITY */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/85" />

              {/* SLEEK INTERFACE RETICLE SCANNER FRAME */}
              <div className="absolute inset-0 border-[2px] border-blue-500/30 m-6 sm:m-8 rounded-3xl pointer-events-none z-10 transition-opacity duration-300">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-1 bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.8)] animate-laser-sweep" />
              </div>

              {/* PAUSE / PLAY ICON OVERLAY */}
              {!isPlaying && isCurrent && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-[2px] z-20">
                  <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                    <Play className="w-8 h-8 fill-white translate-x-0.5" />
                  </div>
                </div>
              )}

              {/* DOUBLE TAP FLOATING HEARTS */}
              <AnimatePresence>
                {heartAnimations.map((heart) => (
                  <motion.div
                    key={heart.id}
                    initial={{ opacity: 1, scale: 0.5, y: 0 }}
                    animate={{ opacity: 0, scale: 1.6, y: -60 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.85, ease: 'easeOut' }}
                    style={{ left: heart.x - 30, top: heart.y - 30 }}
                    className="pointer-events-none absolute z-30 text-rose-500 drop-shadow-[0_0_15px_rgba(244,63,94,0.8)]"
                  >
                    <Heart className="w-16 h-16 fill-rose-500" />
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* AI HUD SCANNER OVERLAY */}
              {isScanning && isCurrent && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                  {/* Laser Scan Line */}
                  <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_15px_#3b82f6] animate-laser-sweep z-30" />

                  {/* AI Bounding Box targeting product */}
                  <div
                    style={{
                      left: `${reel.product.boundingBox?.x || 28}%`,
                      top: `${reel.product.boundingBox?.y || 25}%`,
                      width: `${reel.product.boundingBox?.width || 44}%`,
                      height: `${reel.product.boundingBox?.height || 40}%`,
                    }}
                    className="absolute border-2 border-blue-400/90 rounded-2xl shadow-[0_0_30px_rgba(59,130,246,0.5)] flex flex-col justify-between p-2"
                  >
                    {/* Corner Reticles */}
                    <div className="flex justify-between">
                      <div className="w-3 h-3 border-t-2 border-l-2 border-blue-400" />
                      <div className="w-3 h-3 border-t-2 border-r-2 border-blue-400" />
                    </div>

                    {/* Detection Badge */}
                    <div className="mx-auto px-2.5 py-1 rounded-full bg-zinc-950/90 border border-blue-500/80 backdrop-blur-md text-[10px] font-mono text-blue-300 flex items-center gap-1.5 shadow-lg">
                      <span className="w-2 h-2 rounded-full bg-green-400 animate-ping" />
                      <span>{reel.product.brand} Vision AI ({((reel.product.matchScore || 0.985) * 100).toFixed(1)}%)</span>
                    </div>

                    <div className="flex justify-between">
                      <div className="w-3 h-3 border-b-2 border-l-2 border-blue-400" />
                      <div className="w-3 h-3 border-b-2 border-r-2 border-blue-400" />
                    </div>
                  </div>
                </div>
              )}

              {/* TOP HEADER CONTROLS (Sound, Camera Scan, Up/Down Nav) */}
              <div className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-auto">
                <div className="flex items-center gap-2">
                  <div className="px-3.5 py-1.5 rounded-full bg-zinc-900/90 border border-white/10 text-xs font-semibold text-white/90 flex items-center gap-2 shadow-md">
                    <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e] animate-pulse" />
                    <span className="font-bold">Comflu</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCustomScan();
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 text-xs font-medium text-white flex items-center gap-1.5 transition-all shadow-md active:scale-95"
                    id="btn-open-camera-scan"
                  >
                    <Camera className="w-3.5 h-3.5 text-blue-400" />
                    <span>Scan with AI</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Sound Toggle */}
                  <button
                    onClick={toggleMute}
                    className="w-9 h-9 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-white/10 text-white flex items-center justify-center transition-all shadow-md active:scale-95"
                    id="btn-toggle-sound"
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4 text-white/70" /> : <Volume2 className="w-4 h-4 text-white" />}
                  </button>
                </div>
              </div>

              {/* RIGHT ACTION BAR (Creator Avatar + Follow, AI Scan, Like, Comments, Share, Bookmark) */}
              <div className="absolute right-3.5 bottom-28 z-30 flex flex-col items-center gap-4 pointer-events-auto">
                {/* Creator Avatar with Circular Follow (+) Badge */}
                <div className="relative flex flex-col items-center mb-1">
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onOpenUserProfile) {
                        onOpenUserProfile({
                          name: reel.creatorName,
                          handle: reel.creatorHandle,
                          avatar: reel.creatorAvatar,
                          verified: reel.creatorVerified,
                        });
                      }
                    }}
                    className="w-11 h-11 rounded-full border-2 border-white/40 overflow-hidden cursor-pointer hover:scale-105 active:scale-95 transition-transform shadow-lg bg-neutral-800"
                    title={`${reel.creatorName} Profilini Görüntüle`}
                  >
                    <img
                      src={reel.creatorAvatar}
                      alt={reel.creatorName}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Follow Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const isNowFollowed = !followedCreators[reel.creatorHandle];
                      setFollowedCreators((prev) => ({ ...prev, [reel.creatorHandle]: isNowFollowed }));
                      showToast(isNowFollowed ? `${reel.creatorName} takip edildi! ✨` : `${reel.creatorName} takipten çıkarıldı.`);
                    }}
                    className={`absolute -bottom-1.5 p-1 rounded-full transition-all duration-300 shadow-md ${
                      followedCreators[reel.creatorHandle]
                        ? 'bg-emerald-500 text-white scale-90'
                        : 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse'
                    }`}
                    title={followedCreators[reel.creatorHandle] ? 'Takip Ediliyor' : 'Takip Et'}
                  >
                    {followedCreators[reel.creatorHandle] ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : (
                      <Plus className="w-3 h-3 stroke-[3]" />
                    )}
                  </button>
                </div>

                {/* AI HUD Scan Button */}
                <button
                  onClick={triggerScanAnimation}
                  className="flex flex-col items-center gap-1 group active:scale-95 transition-transform"
                  id={`btn-scan-product-${reel.id}`}
                  title="Scan Product with AI"
                >
                  <div className="p-3 bg-blue-600/20 border border-blue-500/40 rounded-full backdrop-blur-xl flex items-center justify-center text-blue-400 group-hover:bg-blue-600/30 transition-all shadow-[0_0_15px_rgba(59,130,246,0.4)]">
                    <Sparkles className="w-5 h-5 animate-spin-slow" />
                  </div>
                  <span className="text-[10px] font-bold text-blue-400">AI Scan</span>
                </button>

                {/* Like Button */}
                <button
                  onClick={(e) => toggleLike(e, reel.id)}
                  className="flex flex-col items-center gap-1 group active:scale-90 transition-transform"
                  id={`btn-like-${reel.id}`}
                >
                  <div className={`p-3 bg-white/10 rounded-full backdrop-blur-xl flex items-center justify-center transition-all hover:bg-white/20 ${isLiked ? 'text-rose-500 bg-rose-500/20' : 'text-white'}`}>
                    <Heart className={`w-5 h-5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </div>
                  <span className="text-[10px] font-bold text-zinc-300">
                    {(reel.likesCount + (isLiked ? 1 : 0)).toLocaleString('en-US')}
                  </span>
                </button>

                {/* Comment Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenComments(reel);
                  }}
                  className="flex flex-col items-center gap-1 group active:scale-90 transition-transform"
                  id={`btn-comment-${reel.id}`}
                >
                  <div className="p-3 bg-white/10 rounded-full backdrop-blur-xl text-white hover:bg-white/20 flex items-center justify-center transition-all">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold text-zinc-300">
                    {reel.commentsCount.toLocaleString('en-US')}
                  </span>
                </button>

                {/* Share Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (navigator.share) {
                      navigator.share({
                        title: reel.title,
                        text: `${reel.product.productName} - Vible Ads ile en uygun fiyatı keşfet!`,
                        url: window.location.href,
                      }).catch(() => {});
                    } else {
                      navigator.clipboard?.writeText(window.location.href);
                      showToast('Video bağlantısı panoya kopyalandı! 📋✨');
                    }
                  }}
                  className="flex flex-col items-center gap-1 group active:scale-90 transition-transform"
                  id={`btn-share-${reel.id}`}
                >
                  <div className="p-3 bg-white/10 rounded-full backdrop-blur-xl text-white hover:bg-white/20 flex items-center justify-center transition-all">
                    <Share2 className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold text-zinc-300">Paylaş</span>
                </button>

                {/* Bookmark Button */}
                <button
                  onClick={(e) => {
                    toggleBookmark(e, reel.id);
                    if (!isBookmarked) {
                      showToast('Ürün istek listenize kaydedildi! 🛍️');
                    }
                  }}
                  className="flex flex-col items-center gap-1 group active:scale-90 transition-transform"
                  id={`btn-bookmark-${reel.id}`}
                >
                  <div className={`p-3 bg-white/10 rounded-full backdrop-blur-xl flex items-center justify-center transition-all hover:bg-white/20 ${isBookmarked ? 'bg-amber-500/20 text-amber-400' : 'text-white'}`}>
                    <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </div>
                  <span className="text-[10px] font-bold text-zinc-300">Kaydet</span>
                </button>
              </div>

              {/* LEFT BOTTOM CREATOR INFO & CAPTION */}
              <div className="absolute left-4 right-18 bottom-28 z-20 pointer-events-auto">
                <div 
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenUserProfile) {
                      onOpenUserProfile({
                        name: reel.creatorName,
                        handle: reel.creatorHandle,
                        avatar: reel.creatorAvatar,
                        verified: reel.creatorVerified,
                      });
                    }
                  }}
                  className="flex items-center gap-2 mb-2 cursor-pointer group"
                >
                  <img
                    src={reel.creatorAvatar}
                    alt={reel.creatorName}
                    className="w-9 h-9 rounded-full object-cover border border-white/30 group-hover:scale-105 transition-transform"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white leading-none group-hover:text-blue-300 transition-colors">{reel.creatorName}</span>
                      {reel.creatorVerified && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 fill-blue-400/20" />}
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-zinc-300">
                        {followedCreators[reel.creatorHandle] ? 'Takip Ediliyor' : 'Takip Et'}
                      </span>
                    </div>
                    <span className="text-[11px] text-white/70">{reel.creatorHandle}</span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-white/90 line-clamp-2 leading-relaxed mb-2 drop-shadow-sm font-normal">
                  {reel.description}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {(reel.tags || ['Trend', 'Verified', 'AI']).map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-full bg-white/10 backdrop-blur-md text-[10px] text-white/80 font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Audio Track Marquee */}
                <div className="flex items-center gap-1.5 text-[11px] text-white/70 overflow-hidden">
                  <Disc3 className="w-3.5 h-3.5 animate-spin-slow shrink-0 text-white/80" />
                  <span className="truncate">{reel.soundTitle} - {reel.soundArtist}</span>
                </div>
              </div>

              {/* DYNAMIC ISLAND PRODUCT OVERLAY AT BOTTOM */}
              <div className="absolute bottom-5 left-0 right-0 z-30 px-3 pointer-events-auto">
                <AppleProductCard
                  product={reel.product}
                  reelId={reel.id}
                  mode={dynamicIslandMode}
                  onModeChange={setDynamicIslandMode}
                  onScanRequest={() => triggerScanAnimation({} as any)}
                />
              </div>

              {/* BOTTOM THIN PROGRESS BAR */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10 z-40">
                <div
                  className="h-full bg-emerald-400 transition-all duration-100"
                  style={{ width: `${isCurrent ? videoProgress : 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* QUICK VERTICAL NAVIGATION BUTTONS (DESKTOP / MOUSE USERS) */}
      <div className="hidden sm:flex flex-col gap-2 absolute right-[-52px] top-1/2 -translate-y-1/2 z-50">
        <button
          onClick={scrollToPrev}
          disabled={activeIndex === 0}
          className="w-10 h-10 rounded-full apple-glass text-white/80 hover:text-white disabled:opacity-30 flex items-center justify-center transition-all shadow-lg hover:scale-105 active:scale-95"
          id="btn-scroll-prev"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          onClick={scrollToNext}
          disabled={activeIndex === reels.length - 1}
          className="w-10 h-10 rounded-full apple-glass text-white/80 hover:text-white disabled:opacity-30 flex items-center justify-center transition-all shadow-lg hover:scale-105 active:scale-95"
          id="btn-scroll-next"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>
      {/* Floating Apple Glassmorphism Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-zinc-900/90 border border-white/20 backdrop-blur-xl text-white text-xs font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.8)] flex items-center gap-2 pointer-events-none"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
