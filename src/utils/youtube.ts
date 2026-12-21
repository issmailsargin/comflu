const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts a validated 11-character YouTube video ID from any standard,
 * Shorts, mobile, or youtu.be URL. Returns null for non-YouTube or invalid URLs.
 */
export function extractYouTubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let candidateUrl = trimmed;
  if (!/^https?:\/\//i.test(candidateUrl)) {
    if (/^(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(candidateUrl)) {
      candidateUrl = `https://${candidateUrl}`;
    } else {
      return null;
    }
  }

  try {
    const parsed = new URL(candidateUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live')
      ) {
        const idPart = parts[1];
        return YOUTUBE_ID_REGEX.test(idPart) ? idPart : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options?: {
    autoplay?: boolean;
    mute?: boolean;
    loop?: boolean;
    enableJsApi?: boolean;
  }
): string {
  const encodedId = encodeURIComponent(videoId);
  const params = new URLSearchParams();
  if (options?.autoplay) params.set('autoplay', '1');
  if (options?.mute) params.set('mute', '1');
  params.set('playsinline', '1');
  params.set('rel', '0');
  params.set('modestbranding', '1');
  if (options?.enableJsApi) {
    params.set('enablejsapi', '1');
    if (typeof window !== 'undefined' && window.location?.origin) {
      params.set('origin', window.location.origin);
    }
  }
  if (options?.loop) {
    params.set('loop', '1');
    params.set('playlist', videoId);
  }
  return `https://www.youtube.com/embed/${encodedId}?${params.toString()}`;
}

export function buildYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export function isLikelyUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return /^(www\.|m\.)?[a-z0-9-]+\.(com|app|co|io|net|org|be)\//i.test(trimmed);
}

export function describeLinkSource(rawUrl: string): {
  label: string;
  hostname: string;
  isImageUrl: boolean;
} {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const lowerPath = parsed.pathname.toLowerCase();
    const isImageUrl = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(lowerPath);

    if (host.includes('youtube.com') || host === 'youtu.be') {
      return {
        label: parsed.pathname.includes('/shorts/') ? 'YouTube Shorts' : 'YouTube Video',
        hostname: host,
        isImageUrl: false,
      };
    }
    if (host.includes('instagram.com')) {
      return { label: 'Instagram Reel / Post', hostname: host, isImageUrl };
    }
    if (host.includes('tiktok.com')) {
      return { label: 'TikTok Video', hostname: host, isImageUrl };
    }
    if (host.includes('amazon.')) {
      return { label: 'Amazon Listing', hostname: host, isImageUrl };
    }
    return {
      label: isImageUrl ? 'Image Link' : 'Product Link',
      hostname: host,
      isImageUrl,
    };
  } catch {
    return { label: 'External Link', hostname: rawUrl.trim(), isImageUrl: false };
  }
}
