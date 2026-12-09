/**
 * Vible Ads / Comflu Guaranteed Marketplace & Google Lens Search URL Generator
 * Never 404s - directly queries official marketplace search engines with encoded product queries.
 */

export interface MarketplaceLinks {
  trendyol: string;
  amazon: string;
  hepsiburada: string;
  googleShopping: string;
  googleLens: string;
}

/**
 * Returns dynamic live marketplace links for any identified product.
 */
export function getMarketplaceLinks(productName: string, imageUrl?: string): MarketplaceLinks {
  const query = encodeURIComponent((productName || 'product').trim());
  const encodedImg = imageUrl && imageUrl.startsWith('http') ? encodeURIComponent(imageUrl) : '';

  return {
    trendyol: `https://www.trendyol.com/sr?q=${query}`,
    amazon: `https://www.amazon.com.tr/s?k=${query}`,
    hepsiburada: `https://www.hepsiburada.com/ara?q=${query}`,
    googleShopping: `https://www.google.com/search?tbm=shop&q=${query}`,
    googleLens: encodedImg 
      ? `https://lens.google.com/uploadbyurl?url=${encodedImg}` 
      : `https://www.google.com/search?q=${query}&tbm=isch`,
  };
}

/**
 * Direct Google Lens Search URL generator with fallback to Google Image/Shopping search
 */
export function getGoogleLensUrl(productName: string, publicImageUrl?: string): string {
  if (publicImageUrl && publicImageUrl.startsWith('http')) {
    return `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(publicImageUrl)}`;
  }
  const query = encodeURIComponent((productName || 'product').trim());
  return `https://www.google.com/search?q=${query}&tbm=shop`;
}

/**
 * Vendor-specific live URL resolver with fallback guarantee
 */
export function getGuaranteedVendorUrl(vendorName: string, productName: string, existingUrl?: string): string {
  const norm = (vendorName || '').toLowerCase();
  const query = encodeURIComponent(productName || 'product');

  if (norm.includes('trendyol')) {
    return `https://www.trendyol.com/sr?q=${query}`;
  }
  if (norm.includes('amazon')) {
    return `https://www.amazon.com.tr/s?k=${query}`;
  }
  if (norm.includes('hepsiburada')) {
    return `https://www.hepsiburada.com/ara?q=${query}`;
  }
  if (norm.includes('google') || norm.includes('lens')) {
    return `https://www.google.com/search?tbm=shop&q=${query}`;
  }
  if (norm.includes('apple')) {
    return `https://www.apple.com/tr/search/${query}?src=globalnav`;
  }
  if (norm.includes('media') || norm.includes('markt')) {
    return `https://www.mediamarkt.com.tr/tr/search.html?query=${query}`;
  }
  if (norm.includes('teknosa')) {
    return `https://www.teknosa.com/arama?s=${query}`;
  }
  if (norm.includes('vatan')) {
    return `https://www.vatanbilgisayar.com/arama/${query}/`;
  }
  if (norm.includes('best buy') || norm.includes('bestbuy')) {
    return `https://www.bestbuy.com/site/searchpage.jsp?st=${query}`;
  }

  // If existingUrl is a valid full link other than a placeholder, keep it
  if (existingUrl && (existingUrl.startsWith('http://') || existingUrl.startsWith('https://')) && !existingUrl.includes('example.com')) {
    return existingUrl;
  }

  return `https://www.amazon.com.tr/s?k=${query}`;
}
