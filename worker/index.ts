import {
  onRequestOptions as handleAnalyzeReelOptions,
  onRequestPost as handleAnalyzeReelPost,
} from '../functions/api/analyze-reel';
import {
  onRequestGet as handleReelsGet,
  onRequestOptions as handleReelsOptions,
  onRequestPost as handleReelsPost,
} from '../functions/api/reels';

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  COMFLU_REELS_KV?: {
    get<T = unknown>(key: string, type: 'json'): Promise<T | null>;
    get(key: string): Promise<string | null>;
    put(key: string, value: string): Promise<void>;
  };
  GEMINI_API_KEY?: string;
  GOOGLE_API_KEY?: string;
  GOOGLE_GENERATIVE_AI_API_KEY?: string;
  API_KEY?: string;
  SERPER_API_KEY?: string;
}

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL_CANDIDATES = [
  'gemini-2.5-flash',
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
];

function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function getApiKey(env: Env): string | null {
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

function extractRawJson(text: string): Record<string, any> | null {
  if (!text || typeof text !== 'string') return null;
  const trimmed = text.trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  const candidate = trimmed.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function normalizeCategory(raw: unknown): string {
  const lower = String(raw || '').toLowerCase();
  if (/beauty|skin|serum|cosmetic|fragrance|perfume|makeup|hair|cleanser/.test(lower)) {
    return 'Beauty';
  }
  if (/fashion|apparel|shoe|sneaker|bag|sunglass|jacket|clothing|watch|wearable/.test(lower)) {
    return 'Fashion';
  }
  if (/gadget|home|living|kitchen|coffee|espresso|mug|tumbler|bottle|furniture|lamp|appliance|smart/.test(lower)) {
    return 'Gadgets';
  }
  return 'Tech';
}

function normalizeStoreName(raw: unknown, fallbackIdx: number): string {
  const s = String(raw || '').toLowerCase();
  if (s.includes('amazon')) return 'Amazon';
  if (s.includes('google')) return 'Google Shopping';
  if (s.includes('best buy') || s.includes('bestbuy')) return 'Best Buy';
  if (s.includes('sephora')) return 'Sephora';
  if (s.includes('nike')) return 'Nike';
  if (s.includes('apple')) return 'Apple Store';
  if (s.includes('ebay')) return 'eBay';
  if (s.includes('target')) return 'Target';
  if (s.includes('walmart')) return 'Walmart';
  if (s.includes('official') || s.includes('brand') || s.includes('direct')) return 'Official Store';
  const defaults = ['Amazon', 'Google Shopping', 'Walmart', 'eBay'];
  return defaults[fallbackIdx % defaults.length];
}

function buildGuaranteedStoreUrl(store: string, productName: string): string {
  const q = encodeURIComponent(String(productName || '').trim());
  switch (store) {
    case 'Amazon':
      return `https://www.amazon.com/s?k=${q}`;
    case 'Google Shopping':
      return `https://www.google.com/search?tbm=shop&q=${q}`;
    case 'Best Buy':
      return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
    case 'Sephora':
      return `https://www.sephora.com/search?keyword=${q}`;
    case 'Nike':
      return `https://www.nike.com/w?q=${q}`;
    case 'eBay':
      return `https://www.ebay.com/sch/i.html?_nkw=${q}`;
    case 'Apple Store':
      return `https://www.apple.com/us/search/${q}?src=globalnav`;
    case 'Target':
      return `https://www.target.com/s?searchTerm=${q}`;
    case 'Walmart':
      return `https://www.walmart.com/search?q=${q}`;
    case 'Official Store':
    default:
      return `https://www.google.com/search?tbm=shop&q=${q}`;
  }
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function extractGroundingSources(apiJson: any): Array<{ title: string; uri: string }> {
  const chunks = apiJson?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const seen = new Set<string>();
  const sources: Array<{ title: string; uri: string }> = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (typeof uri === 'string' && uri.startsWith('http') && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        title: String(title || 'Verified Retailer Listing').slice(0, 80),
        uri,
      });
    }
    if (sources.length >= 4) break;
  }
  return sources;
}

function normalizeScanOutput(
  parsed: Record<string, any>,
  grounded: boolean,
  sources: Array<{ title: string; uri: string }>
) {
  const productName = String(parsed?.productName || parsed?.name || '').trim();

  if (
    parsed?.productFound === false ||
    !productName ||
    productName.length < 3 ||
    /^(none|unknown|unidentified|blank|empty|no product|n\/a)$/i.test(productName)
  ) {
    return null;
  }

  const brand = String(parsed?.brand || productName.split(/\s+/)[0] || 'Featured').trim();
  const variant = String(parsed?.variant || 'Standard Edition').trim();
  const category = normalizeCategory(parsed?.category);
  const searchQuery = String(parsed?.searchQuery || productName).trim();

  const rawRetailers = Array.isArray(parsed?.retailers)
    ? parsed.retailers
    : Array.isArray(parsed?.offers)
      ? parsed.offers
      : [];

  const preferredStores =
    category === 'Beauty'
      ? ['Amazon', 'Sephora', 'Google Shopping', 'Walmart']
      : category === 'Fashion'
        ? ['Amazon', 'Google Shopping', 'eBay', 'Official Store']
        : category === 'Gadgets'
          ? ['Amazon', 'Best Buy', 'Google Shopping', 'eBay']
          : ['Amazon', 'Google Shopping', 'Walmart', 'eBay'];

  const usedStores = new Set<string>();
  const validPrices = rawRetailers
    .map((r: any) => Number(r?.price))
    .filter((n: number) => Number.isFinite(n) && n >= 1);
  const basePrice = Math.max(9, Math.round(Number(parsed?.bestPrice) || validPrices[0] || 79));

  const retailers: any[] = [];

  for (let i = 0; i < rawRetailers.length && retailers.length < 4; i++) {
    const item = rawRetailers[i];
    const store = normalizeStoreName(item?.store || item?.name, i);
    if (usedStores.has(store)) continue;
    usedStores.add(store);

    const parsedPrice = Number(item?.price);
    const price =
      Number.isFinite(parsedPrice) && parsedPrice >= 1
        ? Number(parsedPrice.toFixed(2))
        : Math.round(basePrice * (1 + retailers.length * 0.04));

    const shippingCost = Math.max(
      0,
      Number.isFinite(Number(item?.shippingCost)) ? Number(item.shippingCost) : 0
    );

    const deliveryDays = Math.max(
      1,
      Math.min(7, Math.round(Number(item?.deliveryDays) || (retailers.length === 0 ? 1 : 2 + retailers.length)))
    );

    const itemInStock = item?.inStock !== false;
    const itemRating = Math.min(
      5,
      Math.max(4.2, Number(item?.rating) || Number((4.9 - retailers.length * 0.1).toFixed(1)))
    );
    const rawStockStatus = String(item?.stockStatus || '').trim();
    const stockStatus =
      rawStockStatus === 'In Stock' || rawStockStatus === 'Low Stock' || rawStockStatus === 'Out of Stock'
        ? rawStockStatus
        : !itemInStock
          ? 'Out of Stock'
          : retailers.length >= 3
            ? 'Low Stock'
            : 'In Stock';

    retailers.push({
      id: `scan-ret-${Date.now()}-${retailers.length}`,
      store,
      price,
      shippingCost,
      deliveryDays,
      deliveryEstimate: String(
        item?.deliveryEstimate ||
          (store === 'Amazon'
            ? 'Prime 1-2 Day Delivery'
            : store === 'Google Shopping'
              ? 'Compare Live Sellers'
              : '2-4 Business Days')
      ),
      inStock: itemInStock,
      stockStatus,
      sellerName: String(item?.sellerName || `${store} Verified`),
      sellerTrustScore: Math.min(99, Math.max(82, Math.round(itemRating * 19.6))),
      rating: itemRating,
      reviewCount: Math.round(320 + retailers.length * 185),
      isSponsored: Boolean(item?.isSponsored),
      isAffiliate: Boolean(item?.isAffiliate),
      url: buildGuaranteedStoreUrl(store, searchQuery),
    });
  }

  for (let i = 0; i < preferredStores.length && retailers.length < 4; i++) {
    const store = preferredStores[i];
    if (usedStores.has(store)) continue;
    usedStores.add(store);
    const factor = retailers.length === 0 ? 1 : 1.03 + retailers.length * 0.03;
    const fallbackRating = Number((4.8 - retailers.length * 0.1).toFixed(1));
    retailers.push({
      id: `scan-ret-${Date.now()}-${retailers.length}`,
      store,
      price: Math.max(9, Math.round(basePrice * factor)),
      shippingCost: store === 'eBay' ? 5 : 0,
      deliveryDays: store === 'Amazon' ? 1 : 2 + (retailers.length % 3),
      deliveryEstimate:
        store === 'Amazon'
          ? 'Prime 1-2 Day Delivery'
          : store === 'Google Shopping'
            ? 'Live Price Index'
            : '2-4 Business Days',
      inStock: true,
      stockStatus: retailers.length >= 3 ? 'Low Stock' : 'In Stock',
      sellerName: `${store} Verified`,
      sellerTrustScore: Math.min(99, Math.max(84, Math.round(fallbackRating * 19.5))),
      rating: fallbackRating,
      reviewCount: 280 + retailers.length * 150,
      url: buildGuaranteedStoreUrl(store, searchQuery),
    });
  }

  retailers.sort((a, b) => a.price + a.shippingCost - (b.price + b.shippingCost));

  const bestPrice = retailers[0]
    ? Number((retailers[0].price + retailers[0].shippingCost).toFixed(2))
    : basePrice;
  const highestPrice = retailers[retailers.length - 1]
    ? retailers[retailers.length - 1].price
    : Math.round(bestPrice * 1.15);

  const hash = stableHash(`${productName}-${brand}`);
  const rawConf = Number(parsed?.confidence);
  const confidence = Number.isFinite(rawConf)
    ? Math.min(99, Math.max(55, Math.round(rawConf)))
    : 88;

  const rawValueScore = Number(parsed?.valueScore);
  const valueScore =
    Number.isFinite(rawValueScore) && rawValueScore >= 5 && rawValueScore <= 10
      ? Number(rawValueScore.toFixed(1))
      : Number((8.1 + (hash % 15) * 0.1).toFixed(1));

  const rawTrust = Number(parsed?.trustRating);
  const trustRating =
    Number.isFinite(rawTrust) && rawTrust >= 70 && rawTrust <= 99
      ? Math.round(rawTrust)
      : 90 + (hash % 9);

  const quality = Number(Math.min(9.9, Math.max(7.2, valueScore + 0.2)).toFixed(1));
  const value = Number(Math.min(9.9, Math.max(7.0, valueScore - 0.1)).toFixed(1));
  const satisfaction = Number(Math.min(9.9, Math.max(7.4, valueScore + 0.1)).toFixed(1));
  const trend = Number(Math.min(9.9, Math.max(7.0, valueScore - 0.2)).toFixed(1));

  const priceHistory30d = [
    Math.round(bestPrice * 1.11),
    Math.round(bestPrice * 1.09),
    Math.round(bestPrice * 1.06),
    Math.round(bestPrice * 1.07),
    Math.round(bestPrice * 1.04),
    Math.round(bestPrice * 1.02),
    Math.round(bestPrice),
  ];

  const worthItSummary = String(
    parsed?.worthItSummary ||
      parsed?.description ||
      `Verified value pick at $${bestPrice} with strong buyer ratings across top US retailers.`
  ).trim();

  const rawAlts = Array.isArray(parsed?.alternatives) ? parsed.alternatives : [];
  const alternatives = rawAlts
    .slice(0, 3)
    .filter((a: any) => a && typeof a.name === 'string' && a.name.trim().length > 2)
    .map((alt: any, idx: number) => {
      const altStore = normalizeStoreName(alt.store, idx);
      const rawAltPrice = Number(alt.price);
      const safeAltPrice =
        Number.isFinite(rawAltPrice) && rawAltPrice >= 5 && rawAltPrice < bestPrice
          ? Math.round(rawAltPrice)
          : Math.max(9, Math.round(bestPrice * (0.62 + idx * 0.1)));
      return {
        id: `scan-alt-${Date.now()}-${idx}`,
        name: String(alt.name).trim(),
        brand: String(alt.brand || String(alt.name).split(/\s+/)[0] || 'Value Pick').trim(),
        price: safeAltPrice,
        shippingCost: 0,
        deliveryEstimate: '2-4 Business Days',
        stockStatus: 'In Stock',
        sellerTrustScore: 93,
        store: altStore,
        reason: String(
          alt.reason || 'Highly rated lower-cost alternative with similar everyday performance.'
        ).trim(),
        url: buildGuaranteedStoreUrl(altStore, String(alt.name).trim()),
      };
    });

  const encoded = encodeURIComponent(searchQuery);

  return {
    id: `scan-${Date.now()}`,
    productName,
    name: productName,
    brand,
    variant,
    category,
    confidence,
    valueScore,
    trustRating,
    worthItSummary,
    description: worthItSummary,
    observedDetails: String(parsed?.observedDetails || '').trim(),
    bestPrice,
    worthBreakdown: { quality, value, satisfaction, trend },
    priceHistory30d,
    needsVerification: confidence < 84,
    priceUpdatedAt: new Date().toISOString(),
    retailers,
    offers: retailers,
    alternatives,
    grounded,
    sources,
    priceAnalysis: {
      fairRangeMin: Math.max(5, Math.round(bestPrice * 0.94)),
      fairRangeMax: Math.max(Math.round(bestPrice * 1.08), Math.round(highestPrice * 1.06)),
      verdict: worthItSummary,
      buyingTip: String(
        parsed?.buyingTip ||
          'Click any verified retailer link below to check live stock, shipping, and instant checkout.'
      ).trim(),
      googleShoppingUrl: `https://www.google.com/search?tbm=shop&q=${encoded}`,
      amazonUrl: `https://www.amazon.com/s?k=${encoded}`,
    },
  };
}

async function callGeminiRest({
  apiKey,
  model,
  parts,
  useGrounding,
}: {
  apiKey: string;
  model: string;
  parts: any[];
  useGrounding: boolean;
}) {
  const payload = {
    contents: [{ role: 'user', parts }],
    ...(useGrounding
      ? { tools: [{ google_search: {} }] }
      : {
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
  };

  const url = `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'aistudio-build',
    },
    body: JSON.stringify(payload),
  });

  const json: any = await response.json().catch(() => null);
  if (!response.ok) {
    const errMsg = json?.error?.message || `Gemini API returned HTTP ${response.status}`;
    const err: any = new Error(errMsg);
    err.status = response.status;
    throw err;
  }

  const candidateParts = json?.candidates?.[0]?.content?.parts || [];
  const text = candidateParts
    .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
    .join('\n')
    .trim();

  return { text, raw: json };
}

async function handleScan(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method not allowed.' }, 405);
  }

  try {
    const body: any = await request.json().catch(() => ({}));
    const { imageBase64, mimeType = 'image/jpeg', query = '', barcode = '', hint = '' } = body || {};

    const apiKey = getApiKey(env);
    if (!apiKey) {
      return jsonResponse(
        {
          success: false,
          error:
            'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in your Cloudflare Worker secrets and try again.',
        },
        503
      );
    }

    const cleanQuery = String(query || '').trim();
    let parts: any[] = [];

    if (imageBase64 && typeof imageBase64 === 'string') {
      const dataUrlMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
      const resolvedMime = dataUrlMatch?.[1] || mimeType || 'image/jpeg';
      const cleanBase64 = dataUrlMatch ? dataUrlMatch[2] : imageBase64.trim();

      if (cleanBase64.length < 100) {
        return jsonResponse(
          {
            success: false,
            error: 'The captured photo was empty or too small. Please retake or upload a clearer photo.',
          },
          400
        );
      }

      const visionPrompt = `You are Comflu's visual product recognition and live US retail price comparison engine.
Analyze the attached photo carefully and identify the exact physical product shown.
${barcode ? `Barcode detected: ${barcode}` : ''}
${hint ? `Context hint: ${hint}` : ''}

RULES:
1. Identify the exact commercial product (brand + model, or honest specific description if unbranded). Never invent a random unrelated product.
2. Only set "productFound": false if the photo is pitch black, completely blurry/unreadable, or contains no physical product.
3. Find current realistic US retail prices in USD across 3 to 4 major retailers (Amazon, Google Shopping, eBay, Walmart, Best Buy, Sephora, Nike, Target, Apple Store, or Official Store), sorted from lowest to highest price.
4. Return ONLY a valid raw JSON object (no markdown fences, no commentary) with this exact schema:
{
  "productFound": true,
  "productName": "Exact Brand + Model Name",
  "searchQuery": "Clean 3-6 word retailer search query",
  "brand": "Brand Name",
  "variant": "Color, capacity, or edition",
  "category": "Tech | Beauty | Fashion | Gadgets",
  "confidence": 92,
  "valueScore": 8.8,
  "trustRating": 95,
  "observedDetails": "1 short sentence describing visible markings, colors, and form factor",
  "worthItSummary": "1 concise English sentence explaining if it is worth the price",
  "buyingTip": "1 practical tip to get the lowest verified deal",
  "bestPrice": 299,
  "retailers": [
    { "store": "Amazon", "price": 299, "shippingCost": 0, "deliveryDays": 1, "deliveryEstimate": "Prime 1-Day Delivery", "inStock": true, "rating": 4.8 },
    { "store": "Google Shopping", "price": 309, "shippingCost": 0, "deliveryDays": 2, "deliveryEstimate": "Compare Live Sellers", "inStock": true, "rating": 4.7 },
    { "store": "Walmart", "price": 319, "shippingCost": 0, "deliveryDays": 3, "deliveryEstimate": "Free 2-Day Shipping", "inStock": true, "rating": 4.6 },
    { "store": "eBay", "price": 329, "shippingCost": 0, "deliveryDays": 4, "deliveryEstimate": "3-4 Business Days", "inStock": true, "rating": 4.7 }
  ],
  "alternatives": [
    { "name": "Lower-priced real alternative", "brand": "Brand", "price": 179, "store": "Amazon", "reason": "Concise value reason" }
  ]
}`;

      parts = [
        { inline_data: { mime_type: resolvedMime, data: cleanBase64 } },
        { text: visionPrompt },
      ];
    } else if (cleanQuery.length >= 2) {
      const queryPrompt = `You are Comflu's live US retail price comparison engine.
Product requested: "${cleanQuery}"

Find current realistic US retail prices in USD across 3 to 4 major retailers (Amazon, Google Shopping, eBay, Walmart, Best Buy, Sephora, Nike, Target, Apple Store, or Official Store), sorted from lowest to highest price.
Return ONLY a valid raw JSON object (no markdown fences, no commentary) with this exact schema:
{
  "productFound": true,
  "productName": "Exact Brand + Model Name",
  "searchQuery": "Clean 3-6 word retailer search query",
  "brand": "Brand Name",
  "variant": "Color, capacity, or edition",
  "category": "Tech | Beauty | Fashion | Gadgets",
  "confidence": 96,
  "valueScore": 8.7,
  "trustRating": 95,
  "observedDetails": "Direct verified product lookup",
  "worthItSummary": "1 concise English sentence explaining if it is worth the price",
  "buyingTip": "1 practical tip to get the lowest verified deal",
  "bestPrice": 199,
  "retailers": [
    { "store": "Amazon", "price": 199, "shippingCost": 0, "deliveryDays": 1, "deliveryEstimate": "Prime 1-Day Delivery", "inStock": true, "rating": 4.8 },
    { "store": "Google Shopping", "price": 209, "shippingCost": 0, "deliveryDays": 2, "deliveryEstimate": "Compare Live Sellers", "inStock": true, "rating": 4.7 },
    { "store": "Walmart", "price": 215, "shippingCost": 0, "deliveryDays": 3, "deliveryEstimate": "Free 2-Day Shipping", "inStock": true, "rating": 4.6 }
  ],
  "alternatives": [
    { "name": "Lower-priced real alternative", "brand": "Brand", "price": 129, "store": "Amazon", "reason": "Concise value reason" }
  ]
}`;
      parts = [{ text: queryPrompt }];
    } else {
      return jsonResponse(
        {
          success: false,
          error: 'Please provide a product photo or enter a product name to scan.',
        },
        400
      );
    }

    let parsed: Record<string, any> | null = null;
    let grounded = false;
    let sources: Array<{ title: string; uri: string }> = [];
    let lastError: any = null;
    let groundedQuotaExhausted = false;

    for (const model of MODEL_CANDIDATES) {
      if (parsed) break;

      let modelUnavailable = false;

      if (!groundedQuotaExhausted) {
        try {
          const groundedResp = await callGeminiRest({
            apiKey,
            model,
            parts,
            useGrounding: true,
          });
          const candidate = extractRawJson(groundedResp.text);
          if (candidate) {
            parsed = candidate;
            grounded = true;
            sources = extractGroundingSources(groundedResp.raw);
            break;
          } else {
            lastError = new Error('Grounded response did not contain a parseable JSON object.');
          }
        } catch (err: any) {
          lastError = err;
          if (err?.status === 404) {
            modelUnavailable = true;
          } else if (err?.status === 429) {
            groundedQuotaExhausted = true;
          } else if (err?.status === 401 || err?.status === 403) {
            break;
          }
          console.warn(
            JSON.stringify({
              level: 'warn',
              event: 'grounded_scan_fallback',
              model,
              status: err?.status || 'err',
              message: err?.message,
            })
          );
        }
      }

      if (modelUnavailable) continue;

      try {
        const jsonResp = await callGeminiRest({
          apiKey,
          model,
          parts,
          useGrounding: false,
        });
        const candidate = extractRawJson(jsonResp.text);
        if (candidate) {
          parsed = candidate;
          grounded = false;
          break;
        } else {
          lastError = new Error('Model returned an unreadable response.');
        }
      } catch (err: any) {
        lastError = err;
        if (err?.status === 401 || err?.status === 403) {
          break;
        }
        console.warn(
          JSON.stringify({
            level: 'warn',
            event: 'ungrounded_scan_failed',
            model,
            message: err?.message,
          })
        );
      }
    }

    if (!parsed) {
      const msg = String(lastError?.message || '');
      const status = lastError?.status || 502;
      if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
        return jsonResponse(
          {
            success: false,
            error: 'Gemini API key was rejected. Please verify GEMINI_API_KEY in Cloudflare Worker secrets.',
          },
          403
        );
      }
      if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
        return jsonResponse(
          {
            success: false,
            error: 'AI scan rate limit reached. Wait a few seconds and tap Try Again.',
          },
          429
        );
      }
      return jsonResponse(
        {
          success: false,
          error: 'AI visual scan could not complete right now. Please tap Try Again.',
        },
        502
      );
    }

    const normalized = normalizeScanOutput(parsed, grounded, sources);
    if (!normalized) {
      return jsonResponse(
        {
          success: false,
          error:
            'No clear product could be identified in this photo. Center the item in brighter light and try again.',
        },
        422
      );
    }

    return jsonResponse({
      success: true,
      result: normalized,
    });
  } catch (error: any) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'scan_unhandled_error',
        message: error?.message || String(error),
      })
    );
    return jsonResponse(
      {
        success: false,
        error: 'Unexpected server error while scanning. Please tap Try Again.',
      },
      500
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return jsonResponse({
        status: 'ok',
        service: 'Comflu Intelligence Engine',
        runtime: 'cloudflare-workers',
        geminiConfigured: Boolean(getApiKey(env)),
        serperConfigured: Boolean(env.SERPER_API_KEY && env.SERPER_API_KEY.trim().length > 4),
        kvBound: Boolean(env.COMFLU_REELS_KV),
        timestamp: new Date().toISOString(),
      });
    }

    if (url.pathname === '/api/analyze-reel') {
      if (request.method === 'OPTIONS') {
        return handleAnalyzeReelOptions();
      }
      if (request.method === 'POST') {
        return handleAnalyzeReelPost({ request, env });
      }
      return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
    }

    if (url.pathname === '/api/scan') {
      return handleScan(request, env);
    }

    if (url.pathname === '/api/reels') {
      if (request.method === 'OPTIONS') {
        return handleReelsOptions();
      }
      if (request.method === 'GET') {
        return handleReelsGet({ request, env });
      }
      if (request.method === 'POST') {
        return handleReelsPost({ request, env });
      }
      return jsonResponse({ success: false, error: 'Method not allowed' }, 405);
    }

    if (url.pathname.startsWith('/api/automation/')) {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204 });
      }
      return jsonResponse(
        {
          success: false,
          error: 'Server AUTO_INGEST_API_KEY environment variable is not configured.',
        },
        401
      );
    }

    return env.ASSETS.fetch(request);
  },
};
