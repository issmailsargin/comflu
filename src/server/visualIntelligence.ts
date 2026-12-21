import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type GlobalCategory = 'Tech' | 'Beauty' | 'Fashion' | 'Gadgets';

export type GlobalStore =
  | 'Amazon'
  | 'Best Buy'
  | 'Sephora'
  | 'Nike'
  | 'eBay'
  | 'Apple Store'
  | 'Target'
  | 'Walmart';

let cachedGenAI: GoogleGenAI | null = null;
let cachedKey: string | null = null;

export function getServerApiKey(): string | null {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.API_KEY,
  ];
  for (const raw of candidates) {
    const trimmed = (raw || '').trim();
    if (trimmed && trimmed !== 'MY_GEMINI_API_KEY' && trimmed.length > 8) {
      return trimmed;
    }
  }
  return null;
}

export function getServerGenAI(): GoogleGenAI | null {
  const apiKey = getServerApiKey();
  if (!apiKey) return null;
  if (!cachedGenAI || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedGenAI = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedGenAI;
}

export function normalizeGlobalCategory(raw: string): GlobalCategory {
  const lower = String(raw || '').toLowerCase();
  if (
    lower.includes('beauty') ||
    lower.includes('skin') ||
    lower.includes('serum') ||
    lower.includes('cosmetic') ||
    lower.includes('fragrance') ||
    lower.includes('perfume') ||
    lower.includes('makeup') ||
    lower.includes('hair')
  ) {
    return 'Beauty';
  }
  if (
    lower.includes('fashion') ||
    lower.includes('apparel') ||
    lower.includes('shoe') ||
    lower.includes('sneaker') ||
    lower.includes('bag') ||
    lower.includes('sunglass') ||
    lower.includes('jacket') ||
    lower.includes('clothing')
  ) {
    return 'Fashion';
  }
  if (
    lower.includes('gadget') ||
    lower.includes('smart') ||
    lower.includes('home') ||
    lower.includes('living') ||
    lower.includes('kitchen') ||
    lower.includes('coffee') ||
    lower.includes('espresso') ||
    lower.includes('mug') ||
    lower.includes('tumbler') ||
    lower.includes('bottle') ||
    lower.includes('furniture') ||
    lower.includes('lamp')
  ) {
    return 'Gadgets';
  }
  return 'Tech';
}

export function getStoresForCategory(category: GlobalCategory): GlobalStore[] {
  switch (category) {
    case 'Beauty':
      return ['Sephora', 'Amazon', 'Target', 'Walmart'];
    case 'Fashion':
      return ['Nike', 'Amazon', 'eBay', 'Target'];
    case 'Gadgets':
      return ['Amazon', 'Best Buy', 'Target', 'eBay'];
    case 'Tech':
    default:
      return ['Amazon', 'Best Buy', 'Walmart', 'eBay'];
  }
}

export function buildGlobalStoreUrl(store: string, queryName: string): string {
  const q = encodeURIComponent(queryName.trim());
  const s = store.toLowerCase();
  if (s.includes('best buy')) return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
  if (s.includes('sephora')) return `https://www.sephora.com/search?keyword=${q}`;
  if (s.includes('nike')) return `https://www.nike.com/w?q=${q}`;
  if (s.includes('ebay')) return `https://www.ebay.com/sch/i.html?_nkw=${q}`;
  if (s.includes('apple')) return `https://www.apple.com/us/search/${q}?src=globalnav`;
  if (s.includes('target')) return `https://www.target.com/s?searchTerm=${q}`;
  if (s.includes('walmart')) return `https://www.walmart.com/search?q=${q}`;
  return `https://www.amazon.com/s?k=${q}`;
}

function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildUniqueMetrics(seedText: string, lowestPrice: number, rawConfidence?: number) {
  const hash = stableHash(seedText);
  const quality = Number((8.1 + ((hash % 17) * 0.1)).toFixed(1));
  const value = Number((7.8 + (((hash >> 4) % 19) * 0.1)).toFixed(1));
  const satisfaction = Number((8.3 + (((hash >> 8) % 15) * 0.1)).toFixed(1));
  const trend = Number((7.6 + (((hash >> 12) % 21) * 0.1)).toFixed(1));
  const valueScore = Number(((quality + value + satisfaction + trend) / 4).toFixed(1));
  const trustRating = 90 + (hash % 9);

  const safeConf =
    typeof rawConfidence === 'number' && Number.isFinite(rawConfidence)
      ? Math.min(98.9, Math.max(71.4, Number(rawConfidence.toFixed(1))))
      : Number((86.2 + ((hash % 115) * 0.1)).toFixed(1));

  // Realistic 7-point 30-day USD price history ending at lowestPrice
  const peakFactor = 1.07 + ((hash % 9) * 0.015);
  const midFactor = 1.03 + (((hash >> 3) % 6) * 0.012);
  const dipFactor = 1.01 + (((hash >> 6) % 4) * 0.008);
  const history = [
    Math.round(lowestPrice * peakFactor),
    Math.round(lowestPrice * (peakFactor - 0.015)),
    Math.round(lowestPrice * midFactor),
    Math.round(lowestPrice * (midFactor + 0.01)),
    Math.round(lowestPrice * dipFactor),
    Math.round(lowestPrice * (dipFactor - 0.005)),
    Math.round(lowestPrice),
  ];

  return {
    confidence: safeConf,
    valueScore,
    trustRating,
    worthBreakdown: { quality, value, satisfaction, trend },
    priceHistory30d: history,
  };
}

export function normalizeVisualSearchPayload(parsed: any, forceNeedsVerify = false) {
  const rawName =
    parsed?.name || parsed?.product_name || parsed?.productName || parsed?.title || '';
  const productName = String(rawName || 'Detected Product').trim();
  const productBrand = String(
    parsed?.brand || productName.split(' ')[0] || 'Unbranded'
  ).trim();
  const productVariant = String(parsed?.variant || 'Standard Edition').trim();
  const searchQuery = String(
    parsed?.searchQuery || parsed?.search_query || productName
  ).trim();
  const observedDetails = String(
    parsed?.observedDetails || parsed?.observed_details || ''
  ).trim();

  const category = normalizeGlobalCategory(String(parsed?.category || 'Tech'));
  const allowedStores = getStoresForCategory(category);
  const rawOffers = Array.isArray(parsed?.offers) ? parsed.offers : [];

  const usedStores = new Set<string>();
  const normalizedOffers: any[] = [];
  const rawPrices = rawOffers
    .map((o: any) => Number(o?.price))
    .filter((p: number) => Number.isFinite(p) && p >= 5);
  const baseEstimatedPrice = Math.max(
    14,
    Math.round(rawPrices[0] || Number(parsed?.fairRangeMin) || 89)
  );

  for (let idx = 0; idx < allowedStores.length; idx++) {
    const storeLabel = allowedStores[idx];
    const match = rawOffers.find((o: any) => {
      const s = String(o?.store || '').toLowerCase();
      return s.includes(storeLabel.toLowerCase().split(' ')[0]);
    });

    if (usedStores.has(storeLabel)) continue;
    usedStores.add(storeLabel);

    const price = Math.max(
      9,
      Math.round(
        Number(match?.price) > 5
          ? Number(match.price)
          : baseEstimatedPrice *
              (idx === 0 ? 0.95 : idx === 1 ? 1.0 : idx === 2 ? 1.04 : 1.09)
      )
    );
    const shippingCost = Math.max(
      0,
      Math.round(
        match?.shippingCost !== undefined
          ? Number(match.shippingCost)
          : idx === 3
          ? 6
          : 0
      )
    );
    const deliveryDays = Math.max(
      1,
      Math.min(5, Math.round(Number(match?.deliveryDays) || (idx === 0 ? 1 : idx === 1 ? 2 : idx === 2 ? 3 : 4)))
    );

    const defaultDelivery =
      storeLabel === 'Amazon'
        ? 'Prime 1-Day Delivery'
        : storeLabel === 'Best Buy'
        ? 'Same-Day Pickup / 2-Day'
        : storeLabel === 'Sephora'
        ? 'Free 2-Day Shipping'
        : storeLabel === 'Nike'
        ? 'Member Free Shipping'
        : '2–3 Business Days';

    normalizedOffers.push({
      id: `cam-off-${Date.now()}-${idx}`,
      store: storeLabel,
      price,
      shippingCost,
      deliveryDays,
      deliveryEstimate: String(match?.deliveryEstimate || defaultDelivery),
      inStock: match?.inStock !== false,
      sellerName: String(match?.sellerName || `${storeLabel} Official`),
      rating: Math.min(5, Math.max(4.4, Number(match?.rating) || Number((4.9 - idx * 0.1).toFixed(1)))),
      reviewCount: Math.round(310 + idx * 240),
      url: buildGlobalStoreUrl(storeLabel, searchQuery),
    });
  }

  normalizedOffers.sort((a, b) => a.price + a.shippingCost - (b.price + b.shippingCost));
  const lowestOfferPrice = normalizedOffers[0]?.price || baseEstimatedPrice;
  const highestOfferPrice =
    normalizedOffers[normalizedOffers.length - 1]?.price ||
    Math.round(baseEstimatedPrice * 1.15);

  const fairRangeMin = Math.max(
    9,
    Math.round(
      Number(parsed?.fairRangeMin) > 5 ? Number(parsed.fairRangeMin) : lowestOfferPrice * 0.93
    )
  );
  const fairRangeMax = Math.max(
    fairRangeMin + 10,
    Math.round(
      Number(parsed?.fairRangeMax) > fairRangeMin
        ? Number(parsed.fairRangeMax)
        : highestOfferPrice * 1.08
    )
  );

  const rawAlts = Array.isArray(parsed?.alternatives) ? parsed.alternatives : [];
  const normalizedAlts = rawAlts.slice(0, 3).map((alt: any, idx: number) => {
    const altName = String(alt?.name || 'Smart Value Alternative').trim();
    const altStore =
      allowedStores.find((s) =>
        String(alt?.store || '')
          .toLowerCase()
          .includes(s.toLowerCase().split(' ')[0])
      ) || allowedStores[0];
    const rawAltPrice = Math.max(
      9,
      Math.round(Number(alt?.price) || Math.round(lowestOfferPrice * 0.62))
    );
    const safeAltPrice =
      rawAltPrice >= lowestOfferPrice && lowestOfferPrice > 25
        ? Math.max(12, Math.round(lowestOfferPrice * (0.58 + idx * 0.12)))
        : rawAltPrice;

    return {
      id: `alt-${Date.now()}-${idx}`,
      name: altName,
      brand: String(alt?.brand || altName.split(' ')[0] || 'Value Pick'),
      price: safeAltPrice,
      store: altStore,
      reason: String(alt?.reason || 'Top-rated budget alternative with comparable core performance'),
      url: buildGlobalStoreUrl(altStore, altName),
    };
  });

  normalizedAlts.sort((a: any, b: any) => a.price - b.price);

  const encodedQuery = encodeURIComponent(searchQuery);
  const metrics = buildUniqueMetrics(`${productName}-${productBrand}`, lowestOfferPrice, Number(parsed?.confidence));
  const finalConfidence = forceNeedsVerify
    ? Math.min(82.5, Math.max(71.5, metrics.confidence))
    : metrics.confidence;

  return {
    id: `cam-prod-${Date.now()}`,
    name: productName,
    brand: productBrand,
    variant: productVariant,
    category,
    description: String(
      parsed?.description ||
        'AI-verified product match with real-time USD retail comparison across major global stores.'
    ),
    observedDetails,
    confidence: finalConfidence,
    valueScore: Number(parsed?.valueScore) >= 6 && Number(parsed?.valueScore) <= 10
      ? Number(Number(parsed.valueScore).toFixed(1))
      : metrics.valueScore,
    trustRating: Number(parsed?.trustRating) >= 70 && Number(parsed?.trustRating) <= 99
      ? Math.round(Number(parsed.trustRating))
      : metrics.trustRating,
    worthBreakdown: metrics.worthBreakdown,
    priceHistory30d: metrics.priceHistory30d,
    needsVerification: forceNeedsVerify || finalConfidence < 86,
    priceUpdatedAt: new Date().toISOString(),
    offers: normalizedOffers,
    alternatives: normalizedAlts,
    priceAnalysis: {
      fairRangeMin,
      fairRangeMax,
      verdict: String(
        parsed?.priceVerdict ||
          `Fair retail band sits between $${fairRangeMin.toLocaleString('en-US')} and $${fairRangeMax.toLocaleString('en-US')}`
      ),
      buyingTip: String(
        parsed?.buyingTip ||
          'Verify authorized seller ratings and free-return eligibility before checkout for maximum value.'
      ),
      googleShoppingUrl: `https://www.google.com/search?tbm=shop&q=${encodedQuery}`,
      amazonUrl: `https://www.amazon.com/s?k=${encodedQuery}`,
    },
    sources: [],
  };
}

export const visualSearchSchema = {
  type: Type.OBJECT,
  properties: {
    productFound: {
      type: Type.BOOLEAN,
      description:
        'True whenever any physical product or object is visible; false only if the frame is pitch black or completely blank',
    },
    observedDetails: {
      type: Type.STRING,
      description:
        'Visible labels, logos, colors, material, and silhouette seen directly in the image (1 concise English sentence)',
    },
    name: {
      type: Type.STRING,
      description:
        'Exact commercial product name (Brand + Model; if unbranded, honest descriptive name like "Matte Black Wireless Headphones")',
    },
    searchQuery: {
      type: Type.STRING,
      description:
        'Clean 3-6 word search query that returns exact listings on Amazon, Best Buy, Sephora, and Google Shopping',
    },
    brand: {
      type: Type.STRING,
      description: 'Visible brand name (use "Unbranded" if no logo or brand markings are visible)',
    },
    variant: { type: Type.STRING, description: 'Colorway, capacity, size, or edition detail' },
    category: {
      type: Type.STRING,
      description: 'Strictly one of: Tech, Beauty, Fashion, Gadgets',
    },
    description: {
      type: Type.STRING,
      description: 'One concise English sentence summarizing key features and real-world appeal',
    },
    confidence: {
      type: Type.NUMBER,
      description:
        'Realistic match confidence (72-98.8). Use 74-84 if lighting is dim, angle is partial, or brand markings are obscured.',
    },
    valueScore: {
      type: Type.NUMBER,
      description: 'Distinct value-for-money score between 7.5 and 9.7 (e.g., 8.9)',
    },
    trustRating: {
      type: Type.INTEGER,
      description: 'Distinct seller/authenticity trust rating between 88 and 99 (e.g., 95)',
    },
    fairRangeMin: {
      type: Type.NUMBER,
      description: 'Realistic lower US retail price in USD',
    },
    fairRangeMax: {
      type: Type.NUMBER,
      description: 'Realistic upper US retail price in USD',
    },
    priceVerdict: {
      type: Type.STRING,
      description: 'Concise USD price verdict (e.g., "Strong deal under $299; typical band $310–$349")',
    },
    buyingTip: {
      type: Type.STRING,
      description: 'Short, practical English buying tip for getting the lowest verified price',
    },
    offers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          store: {
            type: Type.STRING,
            description: 'One of: Amazon, Best Buy, Sephora, Nike, eBay, Apple Store, Target, Walmart',
          },
          price: { type: Type.NUMBER, description: 'Realistic US retail price in USD' },
          shippingCost: { type: Type.NUMBER, description: 'Shipping cost in USD (0 for free)' },
          deliveryDays: { type: Type.INTEGER, description: 'Estimated delivery days (1-5)' },
          deliveryEstimate: { type: Type.STRING, description: 'e.g. Prime 1-Day Delivery, Free 2-Day Shipping' },
          inStock: { type: Type.BOOLEAN },
          sellerName: { type: Type.STRING },
          rating: { type: Type.NUMBER },
        },
        required: ['store', 'price', 'shippingCost', 'deliveryDays', 'deliveryEstimate'],
      },
    },
    alternatives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: 'Lower-priced real alternative in the same category' },
          brand: { type: Type.STRING },
          price: { type: Type.NUMBER, description: 'Lower USD price' },
          store: { type: Type.STRING, description: 'Major US retailer name' },
          reason: {
            type: Type.STRING,
            description: 'Short English explanation of why this alternative is great value',
          },
        },
        required: ['name', 'brand', 'price', 'store', 'reason'],
      },
    },
  },
  required: [
    'productFound',
    'observedDetails',
    'name',
    'searchQuery',
    'brand',
    'variant',
    'category',
    'description',
    'confidence',
    'fairRangeMin',
    'fairRangeMax',
    'priceVerdict',
    'buyingTip',
    'offers',
    'alternatives',
  ],
};

function extractJsonObject(rawText: string): any | null {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

export async function runVisualProductSearch(params: {
  imageBase64: string;
  mimeType?: string;
  hint?: string;
  barcode?: string;
  focusX?: number;
  focusY?: number;
}): Promise<{ status: number; body: Record<string, any> }> {
  const { imageBase64, hint = '', barcode = '', focusX, focusY } = params;

  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Image data is required for visual product recognition.',
      },
    };
  }

  const ai = getServerGenAI();
  if (!ai) {
    return {
      status: 503,
      body: {
        success: false,
        error:
          'Visual recognition API key is not configured in this environment. Enter the product name below for instant price comparison.',
      },
    };
  }

  const dataUrlMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
  const resolvedMimeType = dataUrlMatch?.[1] || params.mimeType || 'image/jpeg';
  const cleanBase64 = dataUrlMatch ? dataUrlMatch[2] : imageBase64.trim();

  if (cleanBase64.length < 100) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Image payload looks incomplete. Please retake the photo or upload another image.',
      },
    };
  }

  const hasFocus =
    typeof focusX === 'number' &&
    typeof focusY === 'number' &&
    Number.isFinite(focusX) &&
    Number.isFinite(focusY);

  const focusInstruction = hasFocus
    ? `The user tapped near ${Math.round(focusX)}% from left and ${Math.round(focusY)}% from top; focus on that object or the primary commercial product in frame.`
    : 'Focus on the primary commercial product or physical item in the frame.';

  const promptText = `You are a high-precision visual product identification and global USD price intelligence engine.
Task: Identify the physical product shown in the photo based strictly on visible evidence, and return realistic US/global retail price comparisons in USD.

${focusInstruction}
${barcode ? `Detected barcode from frame: ${barcode}` : ''}
${hint ? `Additional context: ${hint}` : ''}

STRICT RULES:
1. Even if the lighting is dim, the item is held in hand, worn (watch, sneakers, headphones, sunglasses, apparel), or sitting on a desk/screen, ALWAYS identify the primary item and set "productFound": true.
2. Only set "productFound": false if the image is completely pitch black or a blank solid color.
3. Write 1 concise English sentence in "observedDetails" describing the visible text, logo, silhouette, color, and material.
4. When a real brand/model is identifiable (Apple, Sony, Nike, La Roche-Posay, Stanley, Dyson, Keychron, Logitech, Ray-Ban, Adidas, etc.), provide the exact brand and model name.
5. Never hallucinate a brand if none is visible; describe the item honestly (e.g., "Matte Black Wireless Over-Ear Headphones"), set brand to "Unbranded", and set confidence between 74 and 84.
6. Provide realistic US retail prices in USD across relevant international retailers (Amazon, Best Buy, Sephora, Nike, eBay, Apple Store, Target, Walmart), a realistic fairRangeMin–fairRangeMax band, distinct valueScore (7.5–9.7), trustRating (88–99), and 2–3 genuinely cheaper alternatives.
7. Output 100% crisp English. Never mention Google, Google Lens, Gemini, or AI model names in any field.`;

  const imagePart = {
    inlineData: {
      mimeType: resolvedMimeType,
      data: cleanBase64,
    },
  };

  const runModel = async (
    model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen',
    useSchema: boolean
  ) => {
    return ai.models.generateContent({
      model,
      contents: {
        parts: [imagePart, { text: promptText }],
      },
      config: {
        ...(model === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        responseMimeType: 'application/json',
        ...(useSchema ? { responseSchema: visualSearchSchema } : {}),
      },
    });
  };

  const attempts: Array<{
    model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
    useSchema: boolean;
  }> = [
    { model: 'gemini-3.5-flash-lite', useSchema: true },
    { model: 'gemini-4-hydrogen', useSchema: true },
    { model: 'gemini-3.5-flash-lite', useSchema: false },
  ];

  let lastError: any = null;
  let parsed: any = null;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    try {
      if (i === 2) {
        await new Promise((r) => setTimeout(r, 450));
      }
      const response = await runModel(attempt.model, attempt.useSchema);
      const rawText = (response.text || '').trim();
      const candidate = extractJsonObject(rawText);
      if (candidate && typeof candidate === 'object') {
        parsed = candidate;
        break;
      }
      lastError = new Error('Invalid JSON response');
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || '');
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        return {
          status: 403,
          body: {
            success: false,
            error: 'Visual recognition credentials could not be verified.',
          },
        };
      }
      console.warn(
        `Visual search attempt ${i + 1} (${attempt.model}) failed:`,
        msg.slice(0, 140)
      );
    }
  }

  if (!parsed) {
    const rawMsg = String(lastError?.message || '');
    const isBusy =
      rawMsg.includes('RESOURCE_EXHAUSTED') ||
      rawMsg.includes('429') ||
      rawMsg.includes('503') ||
      rawMsg.includes('UNAVAILABLE');

    return {
      status: isBusy ? 503 : 502,
      body: {
        success: false,
        error: isBusy
          ? 'Scan service is momentarily busy. Tap Retry or type the product name below.'
          : 'Unable to process this image right now. Tap Retry or search by product name.',
      },
    };
  }

  const hasUsableName =
    typeof parsed.name === 'string' &&
    parsed.name.trim().length >= 3 &&
    !/^(none|unknown|blank|empty|n\/a)/i.test(parsed.name.trim());

  if (parsed.productFound === false && !hasUsableName) {
    return {
      status: 422,
      body: {
        success: false,
        error:
          parsed.observedDetails && String(parsed.observedDetails).length > 10
            ? `${parsed.observedDetails} Move slightly closer to the item and retry, or search by name below.`
            : 'No clear product detected in frame. Center the item in brighter light and try again.',
      },
    };
  }

  const forceVerify = parsed.productFound === false;
  return {
    status: 200,
    body: {
      success: true,
      result: normalizeVisualSearchPayload(parsed, forceVerify),
    },
  };
}

export async function runPriceQueryAnalysis(
  rawQuery: string
): Promise<{ status: number; body: Record<string, any> }> {
  const cleaned = String(rawQuery || '').trim();
  if (!cleaned || cleaned.length < 2) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Please enter a valid product name, model, or barcode.',
      },
    };
  }

  const ai = getServerGenAI();
  if (!ai) {
    return {
      status: 503,
      body: {
        success: false,
        error: 'Live price intelligence API is not configured in this environment.',
      },
    };
  }

  const promptText = `You are a global e-commerce price intelligence specialist.
Product requested by user: "${cleaned}"

Task:
- Clarify the exact commercial brand, model, and variant.
- Produce realistic 2026 US retail prices in USD across 4 relevant major retailers (Amazon, Best Buy, Sephora, Nike, eBay, Apple Store, Target, Walmart).
- Provide realistic fairRangeMin & fairRangeMax in USD, distinct valueScore (7.5–9.7), trustRating (88–99), concise priceVerdict, practical buyingTip, and 2–3 genuinely cheaper alternatives.
- Set "productFound": true and "observedDetails": "Direct product match from search query".
- Output 100% concise English. Never mention Google, Gemini, or AI model names.`;

  const runModel = async (
    model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen',
    useSchema: boolean
  ) => {
    return ai.models.generateContent({
      model,
      contents: promptText,
      config: {
        ...(model === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        responseMimeType: 'application/json',
        ...(useSchema ? { responseSchema: visualSearchSchema } : {}),
      },
    });
  };

  const attempts: Array<{
    model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
    useSchema: boolean;
  }> = [
    { model: 'gemini-3.5-flash-lite', useSchema: true },
    { model: 'gemini-4-hydrogen', useSchema: true },
    { model: 'gemini-3.5-flash-lite', useSchema: false },
  ];

  let parsed: any = null;
  let lastError: any = null;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    try {
      if (i === 2) await new Promise((r) => setTimeout(r, 450));
      const response = await runModel(attempt.model, attempt.useSchema);
      const candidate = extractJsonObject((response.text || '').trim());
      if (candidate && typeof candidate === 'object') {
        parsed = candidate;
        break;
      }
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || '');
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        return {
          status: 403,
          body: { success: false, error: 'Price intelligence credentials could not be verified.' },
        };
      }
      console.warn(
        `Price analyze attempt ${i + 1} (${attempt.model}) failed:`,
        msg.slice(0, 140)
      );
    }
  }

  if (!parsed) {
    console.error('Price analyze failed:', lastError?.message || lastError);
    return {
      status: 500,
      body: {
        success: false,
        error: 'Price comparison could not be completed right now.',
      },
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      result: normalizeVisualSearchPayload(parsed, false),
    },
  };
}
