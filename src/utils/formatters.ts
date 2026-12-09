/**
 * Currency, Number and AI Intelligence Scoring formatters for Comflu
 */

/**
 * Formats price in Turkish Lira according to tr-TR locale standards.
 * Example: 139999 -> "139.999 ₺" or "₺139.999"
 */
export function formatPrice(price: number): string {
  if (typeof price !== 'number' || isNaN(price)) {
    return '0 ₺';
  }

  try {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: price % 1 === 0 ? 0 : 2,
    }).format(price);
  } catch {
    return `${price.toLocaleString('tr-TR')} ₺`;
  }
}

/**
 * Formats a generic number using Turkish locale thousands separators.
 */
export function formatNumber(value: number): string {
  if (typeof value !== 'number' || isNaN(value)) return '0';
  return value.toLocaleString('tr-TR');
}

/**
 * Returns tailored, realistic, and unique dynamic AI scores for each product.
 */
export function getProductDynamicScores(productName: string, id?: string) {
  const norm = (productName || '').toLowerCase();

  // Explicit preset scores from user prompt / specifications
  if (norm.includes('crocs')) {
    return { match: 0.962, valueScore: 8.4, trustScore: 91, latencyMs: 142 };
  }
  if (norm.includes('vision pro') || norm.includes('apple vision')) {
    return { match: 0.989, valueScore: 9.1, trustScore: 96, latencyMs: 178 };
  }
  if (norm.includes('sony') || norm.includes('wh-1000xm5') || norm.includes('xm5')) {
    return { match: 0.978, valueScore: 9.5, trustScore: 98, latencyMs: 154 };
  }
  if (norm.includes('nothing') || norm.includes('phone (2)')) {
    return { match: 0.954, valueScore: 8.8, trustScore: 93, latencyMs: 165 };
  }
  if (norm.includes('dyson') || norm.includes('supersonic')) {
    return { match: 0.981, valueScore: 9.3, trustScore: 97, latencyMs: 189 };
  }
  if (norm.includes('stanley') || norm.includes('quencher')) {
    return { match: 0.969, valueScore: 8.9, trustScore: 94, latencyMs: 135 };
  }

  // Deterministic generator for other/uploaded products to ensure unique variation
  let hash = 0;
  const str = (productName + (id || '')).toLowerCase();
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  const match = +(0.940 + (absHash % 55) / 1000).toFixed(3); // 0.940 - 0.994
  const valueScore = +(8.2 + (absHash % 16) / 10).toFixed(1); // 8.2 - 9.7
  const trustScore = 90 + (absHash % 10); // 90 - 99
  const latencyMs = 120 + (absHash % 90); // 120ms - 210ms

  return { match, valueScore, trustScore, latencyMs };
}
