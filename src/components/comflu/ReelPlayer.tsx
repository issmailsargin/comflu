import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { buildMaskedYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '../../utils/youtube';
import { verifyYouTubeEmbeddable } from '../../services/youtubeFeedService';

interface ReelPlayerProps {
  youtubeId?: string;
  mp4Url?: string;
  posterUrl?: string;
  isActive: boolean;
  shouldMountMedia: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  title: string;
  channelName: string;
  onUnavailable?: (youtubeId: string) => void;
  mp4ElementRef?: React.MutableRefObject<HTMLVideoElement | null>;
}

const YOUTUBE_UNAVAILABLE_ERROR_CODES = new Set([2, 5, 100, 101, 150]);

export const ReelPlayer: React.FC<ReelPlayerProps> = ({
  youtubeId,
  mp4Url,
  posterUrl,
  isActive,
  shouldMountMedia,
  isMuted,
  onToggleMute,
  title,
  channelName,
  onUnavailable,
  mp4ElementRef,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const badgeTimerRef = useRef<number | null>(null);
  const reportedErrorRef = useRef(false);

  // Lock initial autoplay param per mounted iframe so activating a pre-warmed slide never reloads it
  const initialAutoplayRef = useRef<boolean>(isActive);
  const wasMountedRef = useRef<boolean>(shouldMountMedia);
  const prevYoutubeIdRef = useRef<string | undefined>(youtubeId);
  const isActiveRef = useRef<boolean>(isActive);
  const isMutedRef = useRef<boolean>(isMuted);

  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [mp4Failed, setMp4Failed] = useState(false);
  const [soundBadgeVisible, setSoundBadgeVisible] = useState(false);

  if (
    (shouldMountMedia && !wasMountedRef.current) ||
    prevYoutubeIdRef.current !== youtubeId
  ) {
    initialAutoplayRef.current = isActive;
  }
  wasMountedRef.current = shouldMountMedia;
  prevYoutubeIdRef.current = youtubeId;
  isActiveRef.current = isActive;
  isMutedRef.current = isMuted;

  const hasYouTube = Boolean(youtubeId);
  const hasMp4 = Boolean(!youtubeId && mp4Url && !mp4Failed);
  const resolvedPoster =
    posterUrl || (youtubeId ? getYouTubeThumbnailUrl(youtubeId) : undefined);

  // Reset iframe loaded flag whenever media unmounts or switches ID
  useEffect(() => {
    if (!shouldMountMedia) {
      setIframeLoaded(false);
    }
  }, [shouldMountMedia, youtubeId]);

  useEffect(() => {
    reportedErrorRef.current = false;
    setMp4Failed(false);
  }, [youtubeId, mp4Url]);

  const sendYouTubeCommand = useCallback((func: string, args: unknown = '') => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: 'command',
          func,
          args,
        }),
        '*'
      );
    } catch {
      // Ignore cross-origin postMessage timing edge cases
    }
  }, []);

  const triggerUnavailable = useCallback(() => {
    if (!youtubeId || reportedErrorRef.current) return;
    reportedErrorRef.current = true;
    onUnavailable?.(youtubeId);
  }, [youtubeId, onUnavailable]);

  // oEmbed pre-check for active/near-active YouTube slides so broken IDs auto-skip silently
  useEffect(() => {
    if (!hasYouTube || !youtubeId || !shouldMountMedia) return;
    let cancelled = false;

    verifyYouTubeEmbeddable(youtubeId).then((ok) => {
      if (!cancelled && !ok) {
        triggerUnavailable();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [hasYouTube, youtubeId, shouldMountMedia, triggerUnavailable]);

  // Listen to YouTube IFrame API postMessage onError events for this iframe
  useEffect(() => {
    if (!hasYouTube || !youtubeId || !shouldMountMedia) return;

    const handleMessage = (event: MessageEvent) => {
      if (
        typeof event.origin !== 'string' ||
        (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com'))
      ) {
        return;
      }
      if (iframeRef.current?.contentWindow && event.source !== iframeRef.current.contentWindow) {
        return;
      }

      let payload: Record<string, unknown> | null = null;
      if (typeof event.data === 'string') {
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === 'object') {
        payload = event.data as Record<string, unknown>;
      }

      if (!payload) return;

      if (payload.event === 'onError') {
        const code = Number(payload.info);
        if (YOUTUBE_UNAVAILABLE_ERROR_CODES.has(code)) {
          triggerUnavailable();
        }
      } else if (
        payload.event === 'infoDelivery' &&
        payload.info &&
        typeof payload.info === 'object'
      ) {
        const infoObj = payload.info as Record<string, unknown>;
        const errCode = Number(infoObj.errorCode ?? infoObj.videoError);
        if (YOUTUBE_UNAVAILABLE_ERROR_CODES.has(errCode)) {
          triggerUnavailable();
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [hasYouTube, youtubeId, shouldMountMedia, triggerUnavailable]);

  // Instant autoplay when active & strict pause + mute when off-screen
  useEffect(() => {
    if (hasYouTube && shouldMountMedia && iframeLoaded) {
      if (isActive) {
        sendYouTubeCommand(isMuted ? 'mute' : 'unMute');
        sendYouTubeCommand('playVideo');
      } else {
        sendYouTubeCommand('mute');
        sendYouTubeCommand('pauseVideo');
      }
    }

    if (hasMp4 && videoRef.current) {
      const el = videoRef.current;
      if (!isActive) {
        el.muted = true;
        el.pause();
      } else {
        el.muted = isMuted;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            el.muted = true;
            const retry = el.play();
            if (retry && typeof retry.catch === 'function') retry.catch(() => {});
          });
        }
      }
    }
  }, [isActive, isMuted, hasYouTube, hasMp4, shouldMountMedia, iframeLoaded, sendYouTubeCommand]);

  useEffect(() => {
    return () => {
      if (badgeTimerRef.current) window.clearTimeout(badgeTimerRef.current);
    };
  }, []);

  const flashCornerSoundBadge = useCallback(() => {
    if (badgeTimerRef.current) window.clearTimeout(badgeTimerRef.current);
    setSoundBadgeVisible(true);
    badgeTimerRef.current = window.setTimeout(() => {
      setSoundBadgeVisible(false);
    }, 1350);
  }, []);

  const handleIframeLoad = () => {
    setIframeLoaded(true);
    const win = iframeRef.current?.contentWindow;
    if (win) {
      try {
        win.postMessage(JSON.stringify({ event: 'listening', id: youtubeId }), '*');
      } catch {
        // Ignore
      }
    }
    sendYouTubeCommand('addEventListener', ['onError']);

    if (isActiveRef.current) {
      window.setTimeout(() => {
        sendYouTubeCommand(isMutedRef.current ? 'mute' : 'unMute');
        sendYouTubeCommand('playVideo');
      }, 60);
    } else {
      window.setTimeout(() => {
        sendYouTubeCommand('mute');
        sendYouTubeCommand('pauseVideo');
      }, 60);
    }
  };

  // Single tap anywhere on the clean video frame toggles Mute/Unmute (never pauses or blocks)
  const handleFrameTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isActive) return;

    const nextMuted = !isMuted;
    onToggleMute();
    flashCornerSoundBadge();

    if (hasYouTube) {
      sendYouTubeCommand(nextMuted ? 'mute' : 'unMute');
      sendYouTubeCommand('playVideo');
      return;
    }

    if (hasMp4 && videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (videoRef.current.paused) {
        const p = videoRef.current.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }
  };

  const setMp4Ref = (node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (mp4ElementRef) {
      mp4ElementRef.current = node;
    }
  };

  const embedUrl =
    hasYouTube && youtubeId
      ? buildMaskedYouTubeEmbedUrl(youtubeId, initialAutoplayRef.current)
      : '';

  return (
    <div className="relative h-full w-full overflow-hidden bg-black select-none">
      {/* Lightweight Thumbnail Layer (always ready behind iframe & used for virtualized slides outside ±1) */}
      {resolvedPoster && (!shouldMountMedia || (hasYouTube && !iframeLoaded)) && (
        <img
          src={resolvedPoster}
          alt={title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-80"
        />
      )}

      {/* Virtualized Media Layer: ONLY mounts iframe/video when within currentIndex ± 1 */}
      {shouldMountMedia && hasYouTube && youtubeId ? (
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-black">
          <iframe
            key={youtubeId}
            ref={iframeRef}
            src={embedUrl}
            title={`${title} · ${channelName}`}
            allow="autoplay; encrypted-media; accelerometer; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={handleIframeLoad}
            onError={triggerUnavailable}
            tabIndex={-1}
            className={`pointer-events-none h-full w-full scale-[1.22] border-0 transition-opacity duration-200 ${
              iframeLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      ) : shouldMountMedia && hasMp4 ? (
        <video
          ref={setMp4Ref}
          src={mp4Url}
          autoPlay={isActive}
          loop
          muted={isMuted || !isActive}
          playsInline
          disablePictureInPicture
          preload="metadata"
          crossOrigin="anonymous"
          {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
          onError={() => setMp4Failed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/70" />
      )}

      {/* Full-Frame Transparent Gesture Overlay (prevents iframe scroll-hijacking; single tap toggles Mute/Unmute) */}
      <div
        role="button"
        tabIndex={-1}
        aria-label={isMuted ? 'Sesi açmak için dokun' : 'Sessize almak için dokun'}
        onClick={handleFrameTap}
        className="pointer-events-auto absolute inset-0 z-10 cursor-pointer touch-pan-y"
      />

      {/* Tiny Auto-Fading Corner Sound Badge (Zero Center Clutter) */}
      {isActive && (
        <button
          type="button"
          onClick={handleFrameTap}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={isMuted ? 'Sesi Aç' : 'Sessize Al'}
          className={`pointer-events-auto absolute right-3 top-3 z-30 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-md transition-opacity duration-300 active:scale-[0.95] ${
            soundBadgeVisible ? 'opacity-100' : 'opacity-45 hover:opacity-95'
          }`}
        >
          {isMuted ? (
            <VolumeX className="h-3.5 w-3.5 text-white/85" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-[#3B82F6]" />
          )}
          {soundBadgeVisible && (
            <span className="pr-0.5 text-[10px] tracking-tight">
              {isMuted ? 'Sessiz' : 'Ses Açık'}
            </span>
          )}
        </button>
      )}
    </div>
  );
};
