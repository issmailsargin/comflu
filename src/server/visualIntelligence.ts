import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type TRCategory = 'Kozmetik' | 'Teknoloji' | 'Moda' | 'Ev & Yaşam';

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

export function normalizeTRCategory(raw: string): TRCategory {
  const lower = String(raw || '').toLowerCase();
  if (
    lower.includes('kozmetik') ||
    lower.includes('beauty') ||
    lower.includes('skin') ||
    lower.includes('cilt') ||
    lower.includes('parfüm') ||
    lower.includes('makyaj') ||
    lower.includes('bakım')
  ) {
    return 'Kozmetik';
  }
  if (
    lower.includes('moda') ||
    lower.includes('fashion') ||
    lower.includes('giyim') ||
    lower.includes('ayakkab') ||
    lower.includes('çanta') ||
    lower.includes('gözlük') ||
    lower.includes('tekstil') ||
    lower.includes('saat')
  ) {
    return 'Moda';
  }
  if (
    lower.includes('ev') ||
    lower.includes('yaşam') ||
    lower.includes('home') ||
    lower.includes('mutfak') ||
    lower.includes('kahve') ||
    lower.includes('termos') ||
    lower.includes('mobilya') ||
    lower.includes('bardak') ||
    lower.includes('şişe')
  ) {
    return 'Ev & Yaşam';
  }
  return 'Teknoloji';
}

export function buildTRStoreUrl(store: string, queryName: string): string {
  const q = encodeURIComponent(queryName.trim());
  const s = store.toLowerCase();
  if (s.includes('hepsi')) return `https://www.hepsiburada.com/ara?q=${q}`;
  if (s.includes('amazon')) return `https://www.amazon.com.tr/s?k=${q}`;
  if (s.includes('n11')) return `https://www.n11.com/arama?q=${q}`;
  return `https://www.trendyol.com/sr?q=${q}`;
}

export function normalizeVisualSearchPayload(parsed: any, forceNeedsVerify = false) {
  const rawName =
    parsed?.name || parsed?.product_name || parsed?.productName || parsed?.title || '';
  const productName = String(rawName || 'Tespit Edilen Ürün').trim();
  const productBrand = String(
    parsed?.brand || productName.split(' ')[0] || 'Genel / Markasız'
  ).trim();
  const productVariant = String(parsed?.variant || 'Standart').trim();
  const searchQuery = String(
    parsed?.searchQuery || parsed?.search_query || productName
  ).trim();
  const observedDetails = String(
    parsed?.observedDetails || parsed?.observed_details || ''
  ).trim();

  const allowedStores = ['Trendyol', 'Hepsiburada', 'Amazon TR', 'N11'] as const;
  const rawOffers = Array.isArray(parsed?.offers) ? parsed.offers : [];

  const usedStores = new Set<string>();
  const normalizedOffers: any[] = [];
  const rawPrices = rawOffers
    .map((o: any) => Number(o?.price))
    .filter((p: number) => Number.isFinite(p) && p >= 25);
  const baseEstimatedPrice = Math.max(
    49,
    Math.round(rawPrices[0] || Number(parsed?.fairRangeMin) || 990)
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
      29,
      Math.round(
        Number(match?.price) > 20
          ? Number(match.price)
          : baseEstimatedPrice *
              (idx === 0 ? 0.96 : idx === 1 ? 0.99 : idx === 2 ? 1.02 : 1.05)
      )
    );
    const shippingCost = Math.max(
      0,
      Math.round(
        match?.shippingCost !== undefined
          ? Number(match.shippingCost)
          : idx === 3
          ? 49
          : 0
      )
    );
    const deliveryDays = Math.max(
      1,
      Math.min(5, Math.round(Number(match?.deliveryDays) || (idx < 2 ? 1 : idx === 2 ? 2 : 3)))
    );

    const defaultDelivery =
      storeLabel === 'Amazon TR'
        ? 'Prime ile Yarın'
        : storeLabel === 'Hepsiburada'
        ? 'HepsiJet 1-2 Gün'
        : storeLabel === 'Trendyol'
        ? 'Yarın Kapında'
        : '2-3 İş Günü';

    normalizedOffers.push({
      id: `cam-off-${Date.now()}-${idx}`,
      store: storeLabel,
      price,
      shippingCost,
      deliveryDays,
      deliveryEstimate: String(match?.deliveryEstimate || defaultDelivery),
      inStock: match?.inStock !== false,
      sellerName: String(match?.sellerName || `${storeLabel} Yetkili`),
      rating: Math.min(5, Math.max(4.3, Number(match?.rating) || 4.8)),
      reviewCount: Math.round(290 + idx * 135),
      url: buildTRStoreUrl(storeLabel, searchQuery),
    });
  }

  normalizedOffers.sort((a, b) => a.price + a.shippingCost - (b.price + b.shippingCost));
  const lowestOfferPrice = normalizedOffers[0]?.price || baseEstimatedPrice;
  const highestOfferPrice =
    normalizedOffers[normalizedOffers.length - 1]?.price ||
    Math.round(baseEstimatedPrice * 1.15);

  const fairRangeMin = Math.max(
    29,
    Math.round(
      Number(parsed?.fairRangeMin) > 20 ? Number(parsed.fairRangeMin) : lowestOfferPrice * 0.94
    )
  );
  const fairRangeMax = Math.max(
    fairRangeMin + 30,
    Math.round(
      Number(parsed?.fairRangeMax) > fairRangeMin
        ? Number(parsed.fairRangeMax)
        : highestOfferPrice * 1.08
    )
  );

  const rawAlts = Array.isArray(parsed?.alternatives) ? parsed.alternatives : [];
  const normalizedAlts = rawAlts.slice(0, 3).map((alt: any, idx: number) => {
    const altName = String(alt?.name || 'Uygun Fiyatlı Alternatif').trim();
    const altStore =
      allowedStores.find((s) =>
        String(alt?.store || '')
          .toLowerCase()
          .includes(s.toLowerCase().split(' ')[0])
      ) || 'Trendyol';
    const rawAltPrice = Math.max(
      29,
      Math.round(Number(alt?.price) || Math.round(lowestOfferPrice * 0.62))
    );
    const safeAltPrice =
      rawAltPrice >= lowestOfferPrice && lowestOfferPrice > 120
        ? Math.max(39, Math.round(lowestOfferPrice * (0.56 + idx * 0.12)))
        : rawAltPrice;

    return {
      id: `alt-${Date.now()}-${idx}`,
      name: altName,
      brand: String(alt?.brand || altName.split(' ')[0] || 'Alternatif'),
      price: safeAltPrice,
      store: altStore,
      reason: String(alt?.reason || 'Aynı kategoride daha bütçe dostu güvenilir seçenek'),
      url: buildTRStoreUrl(altStore, altName),
    };
  });

  normalizedAlts.sort((a: any, b: any) => a.price - b.price);

  const encodedQuery = encodeURIComponent(searchQuery);
  const rawConfidence = Number(parsed?.confidence);
  const safeConfidence = forceNeedsVerify
    ? Math.min(82, Math.max(68, Number.isFinite(rawConfidence) ? rawConfidence : 76))
    : Math.min(99.5, Math.max(68, Number.isFinite(rawConfidence) ? rawConfidence : 90));

  return {
    id: `cam-prod-${Date.now()}`,
    name: productName,
    brand: productBrand,
    variant: productVariant,
    category: normalizeTRCategory(String(parsed?.category || 'Teknoloji')),
    description: String(
      parsed?.description ||
        'Görüntüden analiz edilen ürünün Türkiye e-ticaret fiyat aralığı ve canlı mağaza karşılaştırması.'
    ),
    observedDetails,
    confidence: safeConfidence,
    needsVerification: forceNeedsVerify || safeConfidence < 88,
    priceUpdatedAt: new Date().toISOString(),
    offers: normalizedOffers,
    alternatives: normalizedAlts,
    priceAnalysis: {
      fairRangeMin,
      fairRangeMax,
      verdict: String(
        parsed?.priceVerdict ||
          `Türkiye piyasasında ortalama ₺${fairRangeMin.toLocaleString('tr-TR')} – ₺${fairRangeMax.toLocaleString('tr-TR')} bandında`
      ),
      buyingTip: String(
        parsed?.buyingTip ||
          'Satın almadan önce Akakçe ve Trendyol satıcı puanını kontrol ederek en güncel kampanyayı yakalayabilirsiniz.'
      ),
      akakceUrl: `https://www.akakce.com/arama/?q=${encodedQuery}`,
      cimriUrl: `https://www.cimri.com/arama?q=${encodedQuery}`,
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
        'Fotoğrafta herhangi bir fiziksel nesne/ürün seçilebiliyorsa true; yalnızca tamamen zifiri karanlık veya tek renk boş bir görüntü ise false',
    },
    observedDetails: {
      type: Type.STRING,
      description:
        'Fotoğrafta gerçekten görünen yazılar, logo, renk, malzeme ve fiziksel form (1 kısa cümle Türkçe)',
    },
    name: {
      type: Type.STRING,
      description:
        'Tam ürün adı (marka + model; markasızsa dürüstçe tam ürün tanımı, ör. "Siyah Paslanmaz Çelik Termos")',
    },
    searchQuery: {
      type: Type.STRING,
      description:
        'Trendyol, Hepsiburada ve Akakçe aramalarında tam eşleşme verecek en net 3-6 kelimelik arama sorgusu',
    },
    brand: {
      type: Type.STRING,
      description: 'Görünen gerçek marka adı (belirgin marka yoksa "Genel / Markasız")',
    },
    variant: { type: Type.STRING, description: 'Renk, boyut, hacim veya model detayı' },
    category: {
      type: Type.STRING,
      description: 'Sadece: Kozmetik, Teknoloji, Moda, Ev & Yaşam',
    },
    description: {
      type: Type.STRING,
      description: 'Ürünün belirgin özelliklerini özetleyen tek cümlelik Türkçe açıklama',
    },
    confidence: {
      type: Type.NUMBER,
      description:
        'Gerçekçi eşleşme güven skoru (68-99). Işık zayıf, açı zor veya marka tam okunmuyorsa 72-84 arası ver.',
    },
    fairRangeMin: {
      type: Type.NUMBER,
      description: 'Bu ürünün Türkiye piyasasındaki gerçekçi en düşük normal satış fiyatı (TRY)',
    },
    fairRangeMax: {
      type: Type.NUMBER,
      description: 'Bu ürünün Türkiye piyasasındaki gerçekçi üst satış fiyatı (TRY)',
    },
    priceVerdict: {
      type: Type.STRING,
      description:
        'Kısa fiyat analizi özeti (örn. "₺1.100 altı çok iyi fırsat, normal bant ₺1.150–₺1.350")',
    },
    buyingTip: {
      type: Type.STRING,
      description: 'Alıcı için kısa ve faydalı satın alma tavsiyesi',
    },
    offers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          store: { type: Type.STRING, description: 'Trendyol, Hepsiburada, Amazon TR veya N11' },
          price: { type: Type.NUMBER, description: 'Gerçekçi Türkiye perakende fiyatı (TRY)' },
          shippingCost: { type: Type.NUMBER, description: 'Kargo ücreti TRY (ücretsiz için 0)' },
          deliveryDays: { type: Type.INTEGER, description: 'Tahmini teslimat günü (1-5)' },
          deliveryEstimate: { type: Type.STRING, description: 'Örn: Yarın Kapında, Prime ile Yarın' },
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
          name: { type: Type.STRING, description: 'Aynı türde daha ucuz gerçek alternatif ürün adı' },
          brand: { type: Type.STRING },
          price: { type: Type.NUMBER, description: 'Daha düşük TRY fiyatı' },
          store: { type: Type.STRING, description: 'Trendyol, Hepsiburada, Amazon TR veya N11' },
          reason: {
            type: Type.STRING,
            description: 'Neden iyi bir uygun fiyatlı alternatif olduğunu anlatan kısa cümle',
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
        error: 'Ürün analizi için görüntü verisi gereklidir.',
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
          'Görsel analiz API anahtarı bu ortamda tanımlı değil (GEMINI_API_KEY). Aşağıdan ürün adını yazarak doğrudan fiyat karşılaştırması yapabilirsiniz.',
      },
    };
  }

  // Respect the actual MIME type embedded in the data URL (e.g. image/png, image/webp, image/jpeg)
  const dataUrlMatch = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
  const resolvedMimeType = dataUrlMatch?.[1] || params.mimeType || 'image/jpeg';
  const cleanBase64 = dataUrlMatch ? dataUrlMatch[2] : imageBase64.trim();

  if (cleanBase64.length < 100) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Görüntü verisi eksik görünüyor. Fotoğrafı tekrar çekin veya galeriden seçin.',
      },
    };
  }

  const hasFocus =
    typeof focusX === 'number' &&
    typeof focusY === 'number' &&
    Number.isFinite(focusX) &&
    Number.isFinite(focusY);

  const focusInstruction = hasFocus
    ? `Kullanıcı kadrajda soldan %${Math.round(focusX)}, üstten %${Math.round(focusY)} civarındaki nesneye odaklandı; oradaki veya karedeki en belirgin fiziksel ürüne odaklan.`
    : 'Görüntüdeki en belirgin fiziksel ürüne odaklan.';

  const promptText = `Sen yüksek isabetli bir görsel ürün tanıma ve Türkiye e-ticaret fiyat analizi uzmanısın.
Görevin: Fotoğraftaki fiziksel ürünü veya eşyayı gerçekten gördüğün görsel kanıtlara dayanarak tespit etmek ve Türkiye piyasasına uygun gerçekçi fiyat analizi sunmak.

${focusInstruction}
${barcode ? `Fotoğraftan okunan barkod numarası: ${barcode}` : ''}
${hint ? `Ek bağlam: ${hint}` : ''}

KRİTİK KURALLAR:
1. Fotoğraf loş ışıkta çekilmiş, elde tutuluyor, bir kişi tarafından giyiliyor (saat, gözlük, kulaklık, ayakkabı, kıyafet, çanta) veya ekran/masa üzerinde duruyor olsa bile karedeki ana ürünü MUTLAKA tespit et ve "productFound": true döndür!
2. Yalnızca görüntü tamamen zifiri karanlık veya düz tek renk boş bir kareyse "productFound": false döndür. Aksi halde daima en belirgin nesneyi dürüstçe tanımla.
3. Önce fotoğrafta gördüğün yazıları, logoları, şekli, malzemeyi ve rengi "observedDetails" alanına 1 kısa Türkçe cümleyle yaz.
4. Ürün üzerinde marka/model seçilebiliyorsa (Nike, Apple, Sony, Samsung, Stanley, Dyson, La Roche-Posay, Logitech, Adidas, Zara, JBL vb.) tam marka ve modelini yaz.
5. Marka logosu görünmüyor veya ışık zayıfsa asla rastgele marka uydurma; ürünü dürüstçe tanımla (örn. "Siyah Kablosuz Kulak Üstü Kulaklık", "Beyaz Seramik Kahve Kupası"), brand alanına "Genel / Markasız" yaz ve confidence değerini 74–84 aralığında ver (böylece kullanıcıdan doğrulama istenir).
6. "searchQuery" alanına Trendyol, Hepsiburada, Amazon TR ve Akakçe'de bu ürünü bulacak en temiz 3-6 kelimelik arama terimini yaz.
7. Türkiye piyasasına uygun gerçekçi TL fiyatları, fairRangeMin–fairRangeMax bandı, kısa priceVerdict ve 2-3 daha ucuz mantıklı alternatif üret.
8. Hiçbir alanda Google, Google Lens, Gemini veya yapay zeka adı geçirme.`;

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

  // Start with ultra-reliable gemini-3.5-flash-lite (fast, zero 503 high-demand spikes)
  // and fall back cleanly to gemini-4-hydrogen + schema-less JSON retry if needed.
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
        await new Promise((r) => setTimeout(r, 500));
      }
      const response = await runModel(attempt.model, attempt.useSchema);
      const rawText = (response.text || '').trim();
      const candidate = extractJsonObject(rawText);
      if (candidate && typeof candidate === 'object') {
        parsed = candidate;
        break;
      }
      lastError = new Error('Geçersiz JSON yanıtı');
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || '');
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        return {
          status: 403,
          body: {
            success: false,
            error: 'Analiz servisi API anahtarı doğrulanamadı.',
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
          ? 'Servis kısa süreli yoğun. Birkaç saniye sonra "Tekrar Dene"ye basın veya ürün adını yazın.'
          : 'Fotoğraf şu an işlenemedi. Tekrar deneyin veya ürün adını aşağıdan yazın.',
      },
    };
  }

  // Only hard-reject if productFound is false AND the model could not even name a generic object
  const hasUsableName =
    typeof parsed.name === 'string' &&
    parsed.name.trim().length >= 3 &&
    !/^(yok|bulunamad|boş|belirsiz|unknown|none|n\/a)/i.test(parsed.name.trim());

  if (parsed.productFound === false && !hasUsableName) {
    return {
      status: 422,
      body: {
        success: false,
        error:
          parsed.observedDetails && String(parsed.observedDetails).length > 10
            ? `${parsed.observedDetails} Ürünü kadraja biraz daha yaklaştırıp tekrar deneyin veya adını yazın.`
            : 'Karede belirgin bir ürün seçilemedi. Ürünü kadraja yaklaştırıp tekrar çekin veya ürün adını aşağıya yazın.',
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
        error: 'Lütfen geçerli bir ürün adı, model veya barkod girin.',
      },
    };
  }

  const ai = getServerGenAI();
  if (!ai) {
    return {
      status: 503,
      body: {
        success: false,
        error: 'Fiyat analizi servisi bu ortamda aktif değil.',
      },
    };
  }

  const promptText = `Sen Türkiye e-ticaret fiyat analizi uzmanısın.
Kullanıcının aradığı ürün: "${cleaned}"

Görev:
- Bu ürünün tam marka, model ve varyant bilgisini netleştir.
- Türkiye'deki 4 büyük pazaryeri (Trendyol, Hepsiburada, Amazon TR, N11) için 2026 Türkiye piyasasına uygun gerçekçi TL fiyat aralığı ve fiyat karşılaştırması üret.
- "fairRangeMin" ve "fairRangeMax" için gerçekçi alt/üst TL bantları, kısa "priceVerdict", faydalı "buyingTip" ve aynı kategoriden daha ucuz 2-3 gerçek alternatif ("alternatives") ekle.
- "productFound": true ve "observedDetails": "Kullanıcı araması üzerinden tam ürün eşleşmesi" olarak ayarla.
- Hiçbir alanda Google, Gemini veya yapay zeka adı geçirme.`;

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
      if (i === 2) await new Promise((r) => setTimeout(r, 500));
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
          body: { success: false, error: 'Fiyat analizi API anahtarı doğrulanamadı.' },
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
        error: 'Fiyat analizi şu an tamamlanamadı.',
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
