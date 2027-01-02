/**
 * Cloudflare Pages Function: /api/reels
 * Persists Creator Studio published Reels globally via Cloudflare KV binding `COMFLU_REELS_KV`.
 */

interface KVNamespaceLike {
  get<T = unknown>(key: string, type: 'json'): Promise<T | null>;
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface PagesEnv {
  COMFLU_REELS_KV?: KVNamespaceLike;
}

interface PagesRequestContext {
  request: Request;
  env: PagesEnv;
}

export interface PersistedStoreEntry {
  name: string;
  price_usd: number;
  url: string;
  in_stock?: boolean;
}

export interface PersistedReelItem {
  id: string;
  youtube_id: string;
  product_name: string;
  brand: string;
  category: 'Tech' | 'Fashion' | 'Beauty' | 'Gadgets';
  creator_name: string;
  description: string;
  price_usd: number;
  stores: PersistedStoreEntry[];
  created_at: string;
}

const KV_KEY = 'global_reels';
const MAX_STORED_REELS = 200;
const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: CORS_HEADERS,
  });
}

function sanitizeText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function normalizeCategory(raw: unknown): 'Tech' | 'Fashion' | 'Beauty' | 'Gadgets' {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (s === 'tech' || s === 'teknoloji') return 'Tech';
  if (s === 'fashion' || s === 'moda') return 'Fashion';
  if (s === 'beauty' || s === 'güzellik' || s === 'guzellik') return 'Beauty';
  if (s === 'gadgets' || s === 'ev & yaşam' || s === 'ev & yasam' || s === 'home') {
    return 'Gadgets';
  }
  return 'Tech';
}

function sanitizeStores(rawStores: unknown, fallbackPrice: number): PersistedStoreEntry[] {
  if (!Array.isArray(rawStores)) return [];
  const valid: PersistedStoreEntry[] = [];
  for (const entry of rawStores.slice(0, 6)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const name = sanitizeText(obj.name, 40);
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';
    const rawPrice = Number(obj.price_usd ?? obj.price ?? fallbackPrice);
    if (!name || !url.startsWith('https://') || url.length > 500) continue;
    if (!Number.isFinite(rawPrice) || rawPrice < 1 || rawPrice > 25000) continue;
    valid.push({
      name,
      price_usd: Math.round(rawPrice * 100) / 100,
      url,
      in_stock: obj.in_stock !== false,
    });
  }
  return valid;
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Access-Control-Max-Age': '86400',
    },
  });
}

export async function onRequestGet(context: PagesRequestContext): Promise<Response> {
  try {
    const kv = context.env?.COMFLU_REELS_KV;
    if (!kv) {
      return jsonResponse([], 200);
    }
    const stored = await kv.get<PersistedReelItem[]>(KV_KEY, 'json');
    const list = Array.isArray(stored) ? stored : [];
    return jsonResponse(list, 200);
  } catch {
    return jsonResponse([], 200);
  }
}

export async function onRequestPost(context: PagesRequestContext): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    const parsed = await context.request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Geçersiz JSON yükü.' }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'İstek gövdesi okunamadı.' }, 400);
  }

  const youtubeId = typeof body.youtube_id === 'string' ? body.youtube_id.trim() : '';
  if (!YOUTUBE_ID_REGEX.test(youtubeId)) {
    return jsonResponse({ error: 'Geçerli bir 11 karakterlik youtube_id gerekli.' }, 400);
  }

  const productName = sanitizeText(body.product_name, 120);
  if (!productName) {
    return jsonResponse({ error: 'product_name alanı boş olamaz.' }, 400);
  }

  const rawPrice = Number(body.price_usd);
  if (!Number.isFinite(rawPrice) || rawPrice < 1 || rawPrice > 25000) {
    return jsonResponse({ error: 'Geçerli bir USD fiyatı (price_usd) gerekli.' }, 400);
  }

  const priceUsd = Math.round(rawPrice * 100) / 100;
  const brand = sanitizeText(body.brand, 60, productName.split(/\s+/)[0] || 'Comflu');
  const category = normalizeCategory(body.category);
  const creatorName = sanitizeText(body.creator_name, 80, 'Comflu İçerik Üreticisi');
  const description = sanitizeText(
    body.description,
    300,
    `${productName} için doğrulanmış ABD mağazaları USD fiyat karşılaştırması.`
  );
  const stores = sanitizeStores(body.stores, priceUsd);

  const savedItem: PersistedReelItem = {
    id: `kv-${youtubeId}-${Date.now().toString(36)}`,
    youtube_id: youtubeId,
    product_name: productName,
    brand,
    category,
    creator_name: creatorName,
    description,
    price_usd: priceUsd,
    stores,
    created_at: new Date().toISOString(),
  };

  try {
    const kv = context.env?.COMFLU_REELS_KV;
    let persisted: 'cloud' | 'local' = 'local';
    if (kv) {
      const existingRaw = await kv.get<PersistedReelItem[]>(KV_KEY, 'json');
      const existing = Array.isArray(existingRaw) ? existingRaw : [];
      const deduped = existing.filter((item) => item?.youtube_id !== youtubeId);
      const updated = [savedItem, ...deduped].slice(0, MAX_STORED_REELS);
      await kv.put(KV_KEY, JSON.stringify(updated));
      persisted = 'cloud';
    }
    return jsonResponse(
      {
        ok: true,
        persisted,
        reel: savedItem,
        ...savedItem,
      },
      201
    );
  } catch {
    return jsonResponse({ ok: false, error: 'Reel kaydedilirken sunucu hatası oluştu.' }, 500);
  }
}
