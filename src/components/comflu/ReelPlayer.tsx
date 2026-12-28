import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { buildMaskedYouTubeEmbedUrl } from '../../utils/youtube';

interface ReelPlayerProps {
  youtubeId?: string;
  mp4Url?: string;
  isActive: boolean;
  title: string;
  channelName: string;
  onPlayingChange?: (playing: boolean) => void;
  mp4ElementRef?: React.MutableRefObject<HTMLVideoElement | null>;
}

export const ReelPlayer: React.FC<ReelPlayerProps> = ({
  youtubeId,
  mp4Url,
  isActive,
  title,
  channelName,
  onPlayingChange,
  mp4ElementRef,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [mp4Failed, setMp4Failed] = useState(false);
  const [tapPulse, setTapPulse] = useState<{ icon: 'play' | 'pause'; key: number } | null>(null);

  const hasYouTube = Boolean(youtubeId);
  const hasMp4 = Boolean(!youtubeId && mp4Url && !mp4Failed);

  const sendYouTubeCommand = useCallback((func: string) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: 'command',
          func,
          args: '',
        }),
        '*'
      );
    } catch {
      // Ignore cross-origin postMessage timing edge cases
    }
  }, []);

  const triggerTapPulse = (icon: 'play' | 'pause') => {
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    setTapPulse({ icon, key: Date.now() });
    pulseTimerRef.current = window.setTimeout(() => {
      setTapPulse(null);
    }, 250);
  };

  useEffect(() => {
    setMp4Failed(false);
  }, [mp4Url]);

  // Reset play state cleanly whenever this Reel activates/deactivates
  useEffect(() => {
    if (!isActive) {
      setIframeLoaded(false);
      setIsPlaying(false);
      onPlayingChange?.(false);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      return;
    }

    setIsPlaying(true);
    onPlayingChange?.(true);

    if (hasMp4 && videoRef.current) {
      const el = videoRef.current;
      el.muted = isMuted;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
            onPlayingChange?.(true);
          })
          .catch(() => {
            el.muted = true;
            setIsMuted(true);
            el.play()
              .then(() => {
                setIsPlaying(true);
                onPlayingChange?.(true);
              })
              .catch(() => {
                setIsPlaying(false);
                onPlayingChange?.(false);
              });
          });
      }
    }
  }, [isActive, hasMp4, youtubeId]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const handleIframeLoad = () => {
    setIframeLoaded(true);
    if (!isMuted) {
      window.setTimeout(() => sendYouTubeCommand('unMute'), 120);
    }
    if (!isPlaying) {
      window.setTimeout(() => sendYouTubeCommand('pauseVideo'), 120);
    }
  };

  const handleTogglePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isActive) return;

    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    onPlayingChange?.(nextPlaying);
    triggerTapPulse(nextPlaying ? 'play' : 'pause');

    if (hasYouTube) {
      sendYouTubeCommand(nextPlaying ? 'playVideo' : 'pauseVideo');
      return;
    }

    if (hasMp4 && videoRef.current) {
      const el = videoRef.current;
      if (nextPlaying) {
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        el.pause();
      }
    }
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (hasYouTube) {
      sendYouTubeCommand(nextMuted ? 'mute' : 'unMute');
      return;
    }

    if (hasMp4 && videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const setMp4Ref = (node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (mp4ElementRef) {
      mp4ElementRef.current = node;
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950 select-none">
      {/* Moving Video Layer — NEVER static photo placeholders */}
      {hasYouTube ? (
        isActive ? (
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-slate-950">
            <iframe
              key={youtubeId}
              ref={iframeRef}
              src={buildMaskedYouTubeEmbedUrl(youtubeId!)}
              title={title}
              allow="autoplay; encrypted-media; accelerometer; gyroscope; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={handleIframeLoad}
              tabIndex={-1}
              className="pointer-events-none h-full w-full scale-[1.22] border-0"
            />
            {!iframeLoaded && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-950">
                <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
                <span className="max-w-[75%] truncate text-[11px] font-medium text-white/75">
                  Loading {channelName}...
                </span>
              </div>
            )}
          </div>
        ) : (
          /* Inactive off-screen slide: sleek dark video-queued surface (no static <img>) */
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-slate-900 via-slate-950 to-black px-6 text-center">
            <div className="h-8 w-8 rounded-full border-2 border-white/15 border-t-blue-400/80 animate-spin" />
            <p className="line-clamp-2 text-xs font-semibold text-white/75">{title}</p>
            <p className="text-[11px] text-white/45">{channelName}</p>
          </div>
        )
      ) : hasMp4 ? (
        <video
          ref={setMp4Ref}
          src={mp4Url}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          disablePictureInPicture
          preload="auto"
          crossOrigin="anonymous"
          {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
          onPlay={() => {
            setIsPlaying(true);
            onPlayingChange?.(true);
          }}
          onPause={() => {
            setIsPlaying(false);
            onPlayingChange?.(false);
          }}
          onError={() => setMp4Failed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-950 px-6 text-center">
          <p className="text-xs font-semibold text-white/80">{title}</p>
          <p className="text-[11px] text-white/50">
            Video stream temporarily unavailable. Swipe to continue browsing.
          </p>
        </div>
      )}

      {/* Transparent Click-Capture Overlay Above Iframe (z-10) so YouTube UI never sees taps/hovers */}
      <div
        role="button"
        tabIndex={0}
        aria-label={isPlaying ? 'Pause video' : 'Play video'}
        onClick={handleTogglePlayPause}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            handleTogglePlayPause(e as unknown as React.MouseEvent);
          }
        }}
        className="absolute inset-0 z-10 cursor-pointer touch-manipulation"
      />

      {/* Sleek Translucent Dark Comflu Pause Overlay (no backdrop-filter over video/iframe for WebKit) */}
      {isActive && !isPlaying && (
        <div
          onClick={handleTogglePlayPause}
          className="absolute inset-0 z-20 flex cursor-pointer touch-manipulation flex-col items-center justify-center gap-3 bg-slate-950/70 transition-opacity duration-200"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-lg transition-transform hover:scale-105">
            <Play className="h-7 w-7 translate-x-0.5 fill-white" />
          </span>
          <span className="text-xs font-semibold tracking-wide text-white/90">
            Paused · Tap to resume
          </span>
        </div>
      )}

      {/* Brief 250ms Tap Pulse on Play/Pause toggle */}
      {tapPulse && isPlaying && (
        <div
          key={tapPulse.key}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
        >
          <span className="animate-tap-pulse flex h-14 w-14 items-center justify-center rounded-full bg-slate-950/65 text-white">
            {tapPulse.icon === 'play' ? (
              <Play className="h-6 w-6 translate-x-0.5 fill-white" />
            ) : (
              <Pause className="h-6 w-6 fill-white" />
            )}
          </span>
        </div>
      )}

      {/* Top-Right Sleek Floating Mute/Unmute Toggle (36px x 36px circle) */}
      <button
        type="button"
        onClick={handleToggleMute}
        onTouchStart={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label={isMuted ? 'Unmute video' : 'Mute video'}
        title={isMuted ? 'Sesi Aç' : 'Sessize Al'}
        className="absolute right-3 top-3 z-30 flex h-9 w-9 touch-manipulation items-center justify-center rounded-full border border-white/15 bg-[#111216]/85 text-white shadow-lg transition-all ease-comflu hover:border-white/30 active:scale-[0.96]"
      >
        {isMuted ? (
          <VolumeX className="h-4 w-4 text-white/80" />
        ) : (
          <Volume2 className="h-4 w-4 text-[#3B82F6]" />
        )}
      </button>
    </div>
  );
};
