import {
  findCanonicalProductSpec,
  validateProductPrice,
} from '../../src/data/productCatalog';

interface AnalyzeReelEnv {
  GEMINI_API_KEY?: string;
  GOOGLE_API_KEY?: string;
  GOOGLE_GENERATIVE_AI_API_KEY?: string;
  API_KEY?: string;
  SERPER_API_KEY?: string;
}

interface AnalyzeReelContext {
  request: Request;
  env: AnalyzeReelEnv;
}

type ReelCategory = 'Tech' | 'Fashion' | 'Beauty' | 'Gadgets';

export interface AnalyzedStoreOffer {
  name: string;
  price_usd: number;
  url: string;
  in_stock: boolean;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

function getGeminiApiKey(env: AnalyzeReelEnv): string | null {
  const candidates = [
    env.GEMINI_API_KEY,
    env.GOOGLE_API_KEY,
    env.GOOGLE_GENERATIVE_AI_API_KEY,
    env.API_KEY,
  ];
  for (const raw of candidates) {
    const trimmed = String(raw || '').trim();
    if (trimmed && trimmed !== 'MY_GEMINI_API_KEY' && trimmed.length > 8) {
      return trimmed;
    }
  }
  return null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 7000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function extractYouTubeId(input: string): string | null {
  const trimmed = String(input || '').trim();
  if (!trimmed) return null;
  if (YOUTUBE_ID_REGEX.test(trimmed)) return trimmed;

  const patterns = [
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/i,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/i,
    /[?&]v=([a-zA-Z0-9_-]{11})/i,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/i,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1] && YOUTUBE_ID_REGEX.test(m[1])) return m[1];
  }
  return null;
}

function normalizeCategory(raw: unknown, textFallback = ''): ReelCategory {
  const s = `${String(raw || '')} ${textFallback}`.toLowerCase();
  if (
    /beauty|skincare|serum|cosmetic|perfume|fragrance|makeup|hair|dyson airwrap|lip|cream|cleanser|sephora|ulta/.test(
      s
    )
  ) {
    return 'Beauty';
  }
  if (
    /fashion|sneaker|shoe|nike|adidas|jordan|new balance|jacket|coat|bag|handbag|sunglass|hoodie|apparel|clothing/.test(
      s
    )
  ) {
    return 'Fashion';
  }
  if (
    /gadget|coffee|espresso|kitchen|desk|lamp|bottle|tumbler|stanley|vacuum|home|living|charger|powerbank|gimbal|pocket 3|action cam|drone/.test(
      s
    )
  ) {
    return 'Gadgets';
  }
  return 'Tech';
}

function isGenericNonProductTitle(title: string): boolean {
  const cleaned = String(title || '')
    .replace(/#\S+/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 3) return true;
  if (
    /^(shorts?|video|reel|clip|test|unboxing|review|haul|fyp|viral|trending|asmr|new|check this out|wait for it|must have|amazon finds?|tiktok made me buy it|ürün|yeni video|öne çıkan ürün)$/i.test(
      cleaned
    )
  ) {
    return true;
  }
  return false;
}

function extractRawJson(text: string): Record<string, unknown> | null {
  if (!text) return null;
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first === -1 || last === -1 || last <= first) return null;
  try {
    return JSON.parse(text.slice(first, last + 1));
  } catch {
    return null;
  }
}

async function fetchNoEmbedMetadata(youtubeId: string): Promise<{
  title: string;
  author_name: string;
  thumbnail_url: string;
} | null> {
  const watchUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
  try {
    const resp = await fetchWithTimeout(
      `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
      { headers: { Accept: 'application/json' } },
      4500
    );
    if (!resp.ok) return null;
    const data: any = await resp.json().catch(() => null);
    if (!data || data.error) return null;
    return {
      title: String(data.title || '').trim(),
      author_name: String(data.author_name || '').trim(),
      thumbnail_url:
        String(data.thumbnail_url || '').trim() ||
        `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
    };
  } catch {
    return null;
  }
}

async function extractProductWithGemini(
  apiKey: string,
  contextText: string
): Promise<{
  product_found: boolean;
  product_name: string;
  brand: string;
  category: ReelCategory;
  search_query: string;
  match_confidence: number;
} | null> {
  const prompt = `You are a product identification engine for a shopping app.
Given this video metadata or hint:
"""
${contextText}
"""

RULES:
1. Extract the exact canonical commercial product name (Brand + Model) featured in this video.
2. NEVER invent prices or guess a random unrelated product if the text does not name a real purchasable product.
3. If no identifiable commercial product is mentioned, set "product_found": false.
4. Return ONLY a raw JSON object with this exact schema:
{
  "product_found": true,
  "product_name": "Canonical Brand + Model Name",
  "brand": "Brand Name",
  "category": "Tech | Fashion | Beauty | Gadgets",
  "search_query": "Clean 3-6 word US retail shopping query",
  "match_confidence": 92
}`;

  for (const model of GEMINI_MODELS) {
    try {
      const url = `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.1,
            },
          }),
        },
        7000
      );
      if (!resp.ok) continue;
      const json: any = await resp.json().catch(() => null);
      const text = (json?.candidates?.[0]?.content?.parts || [])
        .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
        .join('\n');
      const parsed = extractRawJson(text);
      if (!parsed) continue;

      const productFound = parsed.product_found !== false;
      const productName = String(parsed.product_name || '').trim();
      if (!productFound || isGenericNonProductTitle(productName)) {
        return {
          product_found: false,
          product_name: '',
          brand: '',
          category: 'Tech',
          search_query: '',
          match_confidence: 0,
        };
      }

      return {
        product_found: true,
        product_name: productName,
        brand: String(parsed.brand || productName.split(/\s+/)[0] || 'Comflu').trim(),
        category: normalizeCategory(parsed.category, productName),
        search_query: String(parsed.search_query || productName).trim(),
        match_confidence: Math.min(99, Math.max(55, Math.round(Number(parsed.match_confidence) || 88))),
      };
    } catch {
      continue;
    }
  }
  return null;
}

function parseUsdPrice(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  const str = String(raw || '').replace(/,/g, '');
  const match = str.match(/\$?\s*(\d+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const val = Number(match[1]);
  return Number.isFinite(val) && val >= 1 && val <= 25000 ? val : null;
}

function normalizeStoreLabel(raw: string, category: ReelCategory): string {
  const s = String(raw || '').toLowerCase();
  if (s.includes('amazon')) return 'Amazon';
  if (s.includes('best buy') || s.includes('bestbuy')) return 'Best Buy';
  if (s.includes('apple')) return 'Apple Store';
  if (s.includes('walmart')) return 'Walmart';
  if (s.includes('target')) return 'Target';
  if (s.includes('sephora')) return 'Sephora';
  if (s.includes('ulta')) return 'Ulta';
  if (s.includes('nordstrom')) return 'Nordstrom';
  if (s.includes('nike')) return 'Nike';
  if (s.includes('google')) return 'Google Shopping';
  if (s.includes('dji')) return 'DJI Store';
  if (s.includes('ebay')) return 'eBay';
  const cleaned = String(raw || '').trim();
  if (cleaned) return cleaned.slice(0, 32);
  return category === 'Beauty' ? 'Sephora' : 'Amazon';
}

function isAccessoryListing(listingTitle: string, targetProduct: string): boolean {
  const targetLower = targetProduct.toLowerCase();
  const titleLower = listingTitle.toLowerCase();
  const accessoryTerms = [
    'case',
    'cover',
    'screen protector',
    'tempered glass',
    'cable',
    'charger',
    'adapter',
    'strap',
    'band',
    'replacement',
    'ear tips',
    'skin',
    'decal',
    'stand only',
    'mount only',
    'pouch',
    'sleeve',
    'kılıf',
  ];
  for (const term of accessoryTerms) {
    if (titleLower.includes(term) && !targetLower.includes(term)) {
      return true;
    }
  }
  return false;
}

async function lookupSerperShopping(
  serperKey: string,
  searchQuery: string,
  productName: string,
  category: ReelCategory
): Promise<AnalyzedStoreOffer[]> {
  try {
    const resp = await fetchWithTimeout(
      'https://google.serper.dev/shopping',
      {
        method: 'POST',
        headers: {
          'X-API-KEY': serperKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: searchQuery,
          gl: 'us',
          hl: 'en',
          num: 16,
        }),
      },
      7000
    );
    if (!resp.ok) return [];
    const data: any = await resp.json().catch(() => null);
    const items = Array.isArray(data?.shopping) ? data.shopping : [];

    const candidates: Array<{ name: string; price_usd: number; url: string }> = [];
    for (const item of items) {
      const title = String(item?.title || '');
      if (isAccessoryListing(title, productName)) continue;
      const price = parseUsdPrice(item?.price);
      const link = String(item?.link || '').trim();
      if (!price || !link.startsWith('https://')) continue;
      const storeName = normalizeStoreLabel(String(item?.source || ''), category);
      // Reject obvious cross-category mismatches
      if (category === 'Tech' && (storeName === 'Sephora' || storeName === 'Ulta')) continue;
      if (category === 'Beauty' && (storeName === 'Best Buy' || storeName === 'Apple Store')) continue;
      candidates.push({
        name: storeName,
        price_usd: Math.round(price * 100) / 100,
        url: link,
      });
    }

    if (candidates.length === 0) return [];

    // Median outlier filter: discard accessories/cases priced below 45% of median
    const sortedPrices = [...candidates].map((c) => c.price_usd).sort((a, b) => a - b);
    const mid = Math.floor(sortedPrices.length / 2);
    const median =
      sortedPrices.length % 2 === 0
        ? (sortedPrices[mid - 1] + sortedPrices[mid]) / 2
        : sortedPrices[mid];
    const floor = median * 0.45;

    const filtered = candidates
      .filter((c) => c.price_usd >= floor)
      .sort((a, b) => a.price_usd - b.price_usd);

    const deduped: AnalyzedStoreOffer[] = [];
    const seenStores = new Set<string>();
    for (const c of filtered) {
      if (seenStores.has(c.name)) continue;
      seenStores.add(c.name);
      deduped.push({
        name: c.name,
        price_usd: c.price_usd,
        url: c.url,
        in_stock: true,
      });
      if (deduped.length >= 4) break;
    }

    return deduped;
  } catch {
    return [];
  }
}

function estimateRealisticMsrpUsd(productName: string, category: ReelCategory): number {
  const spec = findCanonicalProductSpec(productName);
  if (spec) {
    return spec.typicalUSD;
  }

  const lower = productName.toLowerCase();
  if (/iphone\s*1[567]\s*pro\s*max/.test(lower)) return 1199;
  if (/iphone\s*1[567]\s*pro/.test(lower)) return 999;
  if (/iphone\s*1[567]/.test(lower)) return 799;
  if (/galaxy\s*s2[456]\s*ultra/.test(lower)) return 1299;
  if (/galaxy\s*s2[456]/.test(lower)) return 799;
  if (/macbook\s*pro/.test(lower)) return 1599;
  if (/macbook\s*air/.test(lower)) return 999;
  if (/ipad\s*pro/.test(lower)) return 999;
  if (/ipad\s*air/.test(lower)) return 599;
  if (/apple\s*watch\s*ultra/.test(lower)) return 799;
  if (/apple\s*watch/.test(lower)) return 399;
  if (/airpods\s*max/.test(lower)) return 549;
  if (/airpods\s*pro/.test(lower)) return 249;
  if (/airpods/.test(lower)) return 129;
  if (/playstation\s*5|ps5/.test(lower)) return 499;
  if (/nintendo\s*switch/.test(lower)) return 299;
  if (/dyson\s*airwrap/.test(lower)) return 599;
  if (/dyson\s*(v15|gen5|vacuum)/.test(lower)) return 649;
  if (/osmo\s*pocket\s*3/.test(lower)) return 519;
  if (/gopro|insta360/.test(lower)) return 399;
  if (/drone|mavic|mini\s*[34]\s*pro/.test(lower)) return 759;
  if (/espresso|barista/.test(lower)) return 599;
  if (/headphone|wh-1000xm|quietcomfort|momentum/.test(lower)) return 349;
  if (/earbud|buds|beats/.test(lower)) return 199;
  if (/monitor|oled/.test(lower)) return 499;
  if (/keyboard|keychron|mx\s*mechanical/.test(lower)) return 149;
  if (/mouse|mx\s*master|superlight/.test(lower)) return 99;
  if (/sneaker|jordan|dunk|air\s*max|new\s*balance|samba|gazelle/.test(lower)) return 135;
  if (/perfume|parfum|cologne|fragrance/.test(lower)) return 135;
  if (/serum|moisturizer|cream|sunscreen|cleanser|lip/.test(lower)) return 38;
  if (/tumbler|stanley|yeti|bottle/.test(lower)) return 45;
  if (/jacket|coat|hoodie|fleece/.test(lower)) return 165;
  if (/bag|backpack|tote/.test(lower)) return 145;
  if (/watch|garmin|whoop/.test(lower)) return 299;
  if (/camera|sony\s*a7|fujifilm|x100/.test(lower)) return 1299;

  // Category-aware realistic baseline (distinct per category, never a single hardcoded 4605 value)
  const categoryBaseline: Record<ReelCategory, number> = {
    Tech: 349,
    Fashion: 135,
    Beauty: 48,
    Gadgets: 169,
  };
  return validateProductPrice(productName, category, categoryBaseline[category]);
}

function buildStoreSearchUrl(store: string, query: string): string {
  const q = encodeURIComponent(query.trim());
  switch (store) {
    case 'Amazon':
      return `https://www.amazon.com/s?k=${q}`;
    case 'Best Buy':
      return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
    case 'Apple Store':
      return `https://www.apple.com/us/search/${q}?src=globalnav`;
    case 'Sephora':
      return `https://www.sephora.com/search?keyword=${q}`;
    case 'Ulta':
      return `https://www.ulta.com/search?search=${q}`;
    case 'Nordstrom':
      return `https://www.nordstrom.com/sr?keyword=${q}`;
    case 'Nike':
      return `https://www.nike.com/w?q=${q}`;
    case 'Walmart':
      return `https://www.walmart.com/search?q=${q}`;
    case 'Target':
      return `https://www.target.com/s?searchTerm=${q}`;
    case 'Google Shopping':
    default:
      return `https://www.google.com/search?tbm=shop&q=${q}`;
  }
}

function buildEstimatedStores(
  productName: string,
  basePriceUsd: number,
  category: ReelCategory
): AnalyzedStoreOffer[] {
  const storesByCategory: Record<ReelCategory, string[]> = {
    Tech: ['Amazon', 'Best Buy', 'Walmart', 'Google Shopping'],
    Gadgets: ['Amazon', 'Best Buy', 'Target', 'Google Shopping'],
    Beauty: ['Sephora', 'Ulta', 'Amazon', 'Target'],
    Fashion: ['Nordstrom', 'Amazon', 'Nike', 'Google Shopping'],
  };
  const stores = storesByCategory[category] || storesByCategory.Tech;
  const multipliers = [1.0, 1.03, 1.06, 1.09];
  return stores.map((name, idx) => ({
    name,
    price_usd: Math.round(basePriceUsd * multipliers[idx] * 100) / 100,
    url: buildStoreSearchUrl(name, productName),
    in_stock: true,
  }));
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      'Access-Control-Max-Age': '86400',
    },
  });
}

export async function onRequestPost(context: AnalyzeReelContext): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    const parsed = await context.request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'Could not parse JSON body.' }, 400);
  }

  const rawUrl = String(body.url || '').trim();
  const rawYtId = String(body.youtube_id || '').trim();
  const manualProductName = String(body.manual_product_name || body.product_name || '').trim();
  const filename = String(body.filename || '').trim();
  const hint = String(body.hint || '').trim();
  const requestedCategory = String(body.category || '').trim();

  const youtubeId = extractYouTubeId(rawYtId || rawUrl);
  let videoTitle = '';
  let channelName = 'Comflu İçerik Üreticisi';
  let thumbnailUrl = youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : '';

  if (youtubeId) {
    const meta = await fetchNoEmbedMetadata(youtubeId);
    if (meta) {
      videoTitle = meta.title;
      channelName = meta.author_name || channelName;
      thumbnailUrl = meta.thumbnail_url || thumbnailUrl;
    }
  }

  let productName = manualProductName;
  let brand = '';
  let category: ReelCategory = normalizeCategory(requestedCategory, `${manualProductName} ${videoTitle} ${filename}`);
  let searchQuery = manualProductName;
  let matchConfidence = manualProductName ? 96 : 0;

  if (!productName) {
    const contextText = [
      videoTitle && `Video Title: ${videoTitle}`,
      channelName && `Creator: ${channelName}`,
      filename && `Filename: ${filename}`,
      hint && `Hint: ${hint}`,
    ]
      .filter(Boolean)
      .join('\n');

    const catalogMatch = findCanonicalProductSpec(contextText);
    const geminiKey = getGeminiApiKey(context.env || {});

    if (catalogMatch) {
      productName = catalogMatch.canonicalName;
      brand = catalogMatch.brand || catalogMatch.canonicalName.split(/\s+/)[0] || 'Comflu';
      category = requestedCategory && requestedCategory !== 'auto'
        ? normalizeCategory(requestedCategory)
        : catalogMatch.category;
      searchQuery = catalogMatch.canonicalName;
      matchConfidence = 95;
    } else if (geminiKey && contextText.length >= 3) {
      const extracted = await extractProductWithGemini(geminiKey, contextText);
      if (extracted?.product_found && extracted.product_name) {
        productName = extracted.product_name;
        brand = extracted.brand;
        category =
          requestedCategory && requestedCategory !== 'auto'
            ? normalizeCategory(requestedCategory)
            : extracted.category;
        searchQuery = extracted.search_query || extracted.product_name;
        matchConfidence = extracted.match_confidence;
      }
    } else if (videoTitle && !isGenericNonProductTitle(videoTitle)) {
      const cleanedTitle = videoTitle
        .replace(/#\S+/g, '')
        .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 80);
      if (!isGenericNonProductTitle(cleanedTitle)) {
        productName = cleanedTitle;
        brand = cleanedTitle.split(/\s+/)[0] || 'Comflu';
        searchQuery = cleanedTitle;
        matchConfidence = 76;
      }
    }
  }

  if (!productName || isGenericNonProductTitle(productName)) {
    return jsonResponse({
      ok: true,
      needs_product_name: true,
      youtube_id: youtubeId,
      title: videoTitle,
      channel_name: channelName,
      thumbnail_url: thumbnailUrl,
      category,
      price_source: 'unknown',
    });
  }

  if (!brand) {
    brand = productName.split(/\s+/)[0] || 'Comflu';
  }
  if (!searchQuery) {
    searchQuery = productName;
  }

  const serperKey = String(context.env?.SERPER_API_KEY || '').trim();
  let stores: AnalyzedStoreOffer[] = [];
  let priceSource: 'verified' | 'estimated' = 'estimated';

  if (serperKey) {
    const liveOffers = await lookupSerperShopping(serperKey, searchQuery, productName, category);
    if (liveOffers.length > 0) {
      stores = liveOffers;
      priceSource = 'verified';
    }
  }

  let bestPriceUsd: number;
  if (stores.length > 0) {
    bestPriceUsd = validateProductPrice(productName, category, stores[0].price_usd);
  } else {
    bestPriceUsd = validateProductPrice(
      productName,
      category,
      estimateRealisticMsrpUsd(productName, category)
    );
    stores = buildEstimatedStores(productName, bestPriceUsd, category);
    priceSource = 'estimated';
  }

  return jsonResponse({
    ok: true,
    needs_product_name: false,
    youtube_id: youtubeId,
    title: videoTitle || productName,
    channel_name: channelName,
    thumbnail_url: thumbnailUrl,
    product_name: productName,
    brand,
    category,
    search_query: searchQuery,
    match_confidence: matchConfidence || 90,
    price_usd: bestPriceUsd,
    price_source: priceSource,
    stores,
  });
}
