export function extractYouTubeVideoId(rawInput: string): string | null {
  const input = rawInput.trim();
  if (!input) return null;

  // Bare 11-char YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input;
  }

  const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const parts = parsed.pathname.split('/').filter(Boolean);
      const prefixIdx = parts.findIndex((p) =>
        ['shorts', 'embed', 'live', 'v'].includes(p.toLowerCase())
      );
      if (prefixIdx !== -1 && parts[prefixIdx + 1]) {
        const candidate = parts[prefixIdx + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    // Regex fallback for partial URLs
    const match = input.match(
      /(?:youtube\.com\/(?:shorts|watch\?.*v=|embed|live)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
    );
    if (match?.[1]) return match[1];
  }

  return null;
}

export function isDirectMp4Url(rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('blob:')) return true;
  if (!/^https?:\/\//i.test(trimmed)) return false;
  return /\.(mp4|mov|webm|m4v)(\?.*)?$/i.test(trimmed);
}

export function buildMaskedYouTubeEmbedUrl(videoId: string, autoplay = true): string {
  const originParam =
    typeof window !== 'undefined' && window.location?.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';
  return `https://www.youtube.com/embed/${encodeURIComponent(
    videoId
  )}?autoplay=${autoplay ? '1' : '0'}&mute=1&loop=1&playlist=${encodeURIComponent(
    videoId
  )}&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&fs=0&disablekb=1&enablejsapi=1${originParam}`;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export interface YouTubeOEmbedMeta {
  title: string;
  authorName: string;
  thumbnailUrl?: string;
}

export async function fetchYouTubeOEmbedMeta(
  videoId: string,
  timeoutMs = 2400
): Promise<YouTubeOEmbedMeta | null> {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const endpoints = [
    `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
    `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
  ];

  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(endpoint, { signal: controller.signal });
      if (!resp.ok) continue;
      const json = await resp.json();
      if (json?.error) continue;
      const title = String(json?.title || '').trim();
      const authorName = String(json?.author_name || '').trim();
      if (!title) continue;
      return {
        title,
        authorName: authorName || 'Comflu İçerik Üreticisi',
        thumbnailUrl: typeof json?.thumbnail_url === 'string' ? json.thumbnail_url : undefined,
      };
    } catch {
      // Try next endpoint
    } finally {
      window.clearTimeout(timer);
    }
  }

  return null;
}
