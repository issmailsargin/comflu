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
  const normalized = /^https?:\/\//i.test(rawUrl.trim())
    ? rawUrl.trim()
    : `https://${rawUrl.trim()}`;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const lowerPath = parsed.pathname.toLowerCase();
    const isImageUrl = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(lowerPath);

    if (host.includes('amazon.')) {
      return { label: 'Amazon Listing', hostname: host, isImageUrl };
    }
    if (host.includes('bestbuy.')) {
      return { label: 'Best Buy Listing', hostname: host, isImageUrl };
    }
    if (host.includes('walmart.')) {
      return { label: 'Walmart Listing', hostname: host, isImageUrl };
    }
    if (host.includes('instagram.com')) {
      return { label: 'Instagram Post', hostname: host, isImageUrl };
    }
    if (host.includes('tiktok.com')) {
      return { label: 'TikTok Video', hostname: host, isImageUrl };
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
