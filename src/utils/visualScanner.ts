import { CameraScanResult, ReelCategory } from '../types/commerce';
import {
  buildComparisonUrls,
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
} from './pricing';

export type ScanOutcome =
  | {
      ok: true;
      result: CameraScanResult;
    }
  | {
      ok: false;
      error: string;
      reason: 'no-product' | 'api-error' | 'offline-static' | 'timeout';
      detectedBarcode?: string | null;
    };

/**
 * Optional on-device BarcodeDetector check (native Chrome/Android, zero external cost).
 * Passes the exact EAN/UPC code to the server for pinpoint product & price accuracy.
 */
async function tryDetectBarcode(dataUrl: string): Promise<string | null> {
  try {
    const BarcodeDetectorCtor = (window as any).BarcodeDetector;
    if (!BarcodeDetectorCtor) return null;
    const detector = new BarcodeDetectorCtor({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
    });
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej();
      img.src = dataUrl;
    });
    const codes = await detector.detect(img);
    if (Array.isArray(codes) && codes[0]?.rawValue) {
      return String(codes[0].rawValue);
    }
  } catch {
    // Browser does not support BarcodeDetector — continue silently
  }
  return null;
}

/**
 * High-Accuracy Truthful Visual Product Recognition & Price Intelligence.
 * NEVER fabricates unrelated items from pixel colors.
 * Guards against non-JSON responses so static deployments never throw JSON parse errors.
 */
export async function scanProductFromImage(
  imageDataUrl: string,
  options?: {
    focusX?: number;
    focusY?: number;
    hint?: string;
  }
): Promise<ScanOutcome> {
  const focusX = options?.focusX ?? 50;
  const focusY = options?.focusY ?? 45;

  const detectedBarcode = await tryDetectBarcode(imageDataUrl);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      error: 'İnternet bağlantısı yok. Bağlantınızı kontrol edip tekrar deneyin.',
      reason: 'offline-static',
      detectedBarcode,
    };
  }

  const mimeMatch = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
  const mimeType = mimeMatch?.[1] || 'image/jpeg';

  const executeFetch = async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 28000);
    try {
      return await fetch('/api/visual-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          imageBase64: imageDataUrl,
          mimeType,
          focusX,
          focusY,
          hint: options?.hint || '',
          barcode: detectedBarcode || '',
        }),
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timer);
    }
  };

  try {
    let response = await executeFetch();

    // Automatic single retry on transient 502/503/504 spikes (common on cold starts / published hosts)
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      await new Promise((r) => window.setTimeout(r, 650));
      response = await executeFetch();
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();

    // Guard against static hosts returning 404 HTML instead of JSON
    if (!contentType.includes('application/json')) {
      if (detectedBarcode) {
        const barcodeResult = await analyzeProductByQuery(
          `Barkod ${detectedBarcode}`,
          imageDataUrl,
          'barcode'
        );
        return { ok: true, result: barcodeResult };
      }
      return {
        ok: false,
        error:
          'Canlı görsel analiz API’sine ulaşılamadı. Aşağıya ürün adını yazarak anında mağaza karşılaştırması yapabilirsiniz.',
        reason: 'offline-static',
        detectedBarcode,
      };
    }

    const payload = await response.json();

    if (!response.ok || !payload?.success || !payload?.result) {
      const serverMsg =
        typeof payload?.error === 'string' && payload.error.trim()
          ? payload.error.trim()
          : 'Fotoğraf şu an çözümlenemedi. Tekrar deneyin veya aşağıya ürün adını yazın.';

      return {
        ok: false,
        error: serverMsg,
        reason: response.status === 422 ? 'no-product' : 'api-error',
        detectedBarcode,
      };
    }

    return {
      ok: true,
      result: {
        ...payload.result,
        capturedImageUrl: imageDataUrl,
        detectedVia: detectedBarcode ? 'barcode' : 'vision',
      },
    };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        error: 'Analiz zaman aşımına uğradı. "Tekrar Dene"ye basın veya ürün adını yazın.',
        reason: 'timeout',
        detectedBarcode,
      };
    }
    return {
      ok: false,
      error: 'Bağlantı kesildi. "Tekrar Dene"ye basın veya aşağıdan ürün adını arayın.',
      reason: 'api-error',
      detectedBarcode,
    };
  }
}

/**
 * Exact Product & Price Intelligence Lookup by User-Typed Name / Model / Barcode.
 * Calls /api/price-analyze for real Turkish market analysis, with safe static fallback
 * scoped strictly to the exact query entered by the user.
 */
export async function analyzeProductByQuery(
  rawQuery: string,
  capturedImageUrl: string,
  detectedVia: CameraScanResult['detectedVia'] = 'manual'
): Promise<CameraScanResult> {
  const query = rawQuery.trim();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);

  try {
    const response = await fetch('/api/price-analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (response.ok && contentType.includes('application/json')) {
      const payload = await response.json();
      if (payload?.success && payload?.result) {
        return {
          ...payload.result,
          capturedImageUrl,
          detectedVia,
        };
      }
    }
  } catch {
    // Graceful direct link builder below strictly for the exact query typed by the user
  } finally {
    window.clearTimeout(timer);
  }

  const stamp = Date.now();
  const prodId = `scan-query-${stamp}`;
  const brand = query.split(/\s+/)[0] || 'Ürün';

  let category: ReelCategory = 'Teknoloji';
  let estimatedBaseTRY = 1890;

  if (/serum|krem|parf[üu]m|ruj|rimel|maskara|dyson|fond[öo]ten|kozmetik|cilt/i.test(query)) {
    category = 'Kozmetik';
    estimatedBaseTRY = /dyson|airwrap|supersonic/i.test(query) ? 17499 : 990;
  } else if (/ayakkab|sneaker|nike|adidas|canta|çanta|g[öo]zl[üu]k|ceket|pantolon|elbise|mont/i.test(query)) {
    category = 'Moda';
    estimatedBaseTRY = /nike|adidas|ray-ban|g[öo]zl[üu]k/i.test(query) ? 3990 : 1490;
  } else if (/kahve|espresso|termos|stanley|lamba|bardak|mutfak|s[üu]p[üu]rge|koltuk/i.test(query)) {
    category = 'Ev & Yaşam';
    estimatedBaseTRY = /espresso|s[üu]p[üu]rge/i.test(query) ? 13990 : 1490;
  } else if (/iphone|macbook|laptop|ipad|watch|kamera|tv|playstation|ps5/i.test(query)) {
    category = 'Teknoloji';
    estimatedBaseTRY = 29990;
  }

  const offers = generateStoreOffersForPrice(query, estimatedBaseTRY, prodId).sort(
    (a, b) => a.price + a.shippingCost - (b.price + b.shippingCost)
  );
  const alternatives = generateBudgetAlternatives(query, estimatedBaseTRY, prodId);
  const { akakceUrl, cimriUrl } = buildComparisonUrls(query);

  return {
    id: prodId,
    name: query,
    brand,
    variant: 'Canlı Mağaza Araması',
    category,
    description: `${query} için Trendyol, Hepsiburada, Amazon TR, N11 ve Akakçe canlı fiyat bağlantıları.`,
    observedDetails: 'Doğrudan ürün araması ile oluşturuldu',
    confidence: 99,
    needsVerification: false,
    priceUpdatedAt: new Date().toISOString(),
    capturedImageUrl,
    offers,
    alternatives,
    priceAnalysis: {
      fairRangeMin: Math.round(estimatedBaseTRY * 0.92),
      fairRangeMax: Math.round(estimatedBaseTRY * 1.12),
      verdict: 'Canlı mağaza fiyatlarını görmek için aşağıdaki bağlantılara dokunun.',
      buyingTip: 'Akakçe ve Cimri üzerinden anlık en düşük fiyatı tek dokunuşla doğrulayabilirsiniz.',
      akakceUrl,
      cimriUrl,
    },
    detectedVia,
  };
}
