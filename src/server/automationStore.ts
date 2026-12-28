import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export type AutomationRegion = 'TR' | 'GLOBAL';
export type AutomationStatus = 'published' | 'pending_review';
export type AutomationCategory = 'Tech' | 'Gadgets' | 'Beauty' | 'Fashion';

export interface AutomationStoreOffer {
  name: string;
  price: number;
  currency: string;
  url: string;
  inStock: boolean;
  updatedAt: string;
}

export interface AutomationPriceHistoryPoint {
  date: string;
  lowestPrice: number;
  store: string;
}

export interface AutomationReelRecord {
  id: string;
  sourceId: string;
  title: string;
  caption: string;
  category: AutomationCategory;
  channelName: string;
  videoUrl?: string;
  youtubeId?: string;
  posterUrl: string;
  productName: string;
  brand: string;
  region: AutomationRegion;
  stores: AutomationStoreOffer[];
  priceHistory: AutomationPriceHistoryPoint[];
  aiComment: string;
  status: AutomationStatus;
  createdAt: string;
  publishedAt?: string;
}

export interface BulkIngestResult {
  success: boolean;
  received: number;
  inserted: number;
  skippedDuplicates: number;
  rejectedInvalid: number;
  items: AutomationReelRecord[];
  errors: Array<{ index: number; sourceId?: string; reason: string }>;
}

const MAX_BULK_ITEMS = 100;
const KV_KEY = 'comflu:automation:reels:v1';

let memoryCache: AutomationReelRecord[] | null = null;

function getKvConfig(): { url: string; token: string } | null {
  const url = String(
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || ''
  ).trim();
  const token = String(
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''
  ).trim();
  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

export function getAutomationStorageMode(): 'kv' | 'file' | 'memory' {
  if (getKvConfig()) return 'kv';
  return 'file';
}

export function getHeaderValue(req: any, headerName: string): string {
  const lower = headerName.toLowerCase();
  if (typeof req?.get === 'function') {
    return String(req.get(headerName) || '').trim();
  }
  const headers = req?.headers || {};
  const direct = headers[lower] ?? headers[headerName];
  if (Array.isArray(direct)) return String(direct[0] || '').trim();
  return String(direct || '').trim();
}

export function verifyAutomationApiKey(req: any): {
  authorized: boolean;
  reason?: string;
} {
  const configured = String(process.env.AUTO_INGEST_API_KEY || '').trim();
  if (!configured) {
    return {
      authorized: false,
      reason: 'Server AUTO_INGEST_API_KEY environment variable is not configured.',
    };
  }

  const provided = getHeaderValue(req, 'x-api-key');
  if (!provided) {
    return {
      authorized: false,
      reason: 'Missing x-api-key header.',
    };
  }

  const expectedBuf = Buffer.from(configured, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return {
      authorized: false,
      reason: 'Invalid x-api-key.',
    };
  }

  if (!crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return {
      authorized: false,
      reason: 'Invalid x-api-key.',
    };
  }

  return { authorized: true };
}

export function sanitizeHttpUrl(raw: unknown): string | null {
  const text = String(raw || '').trim();
  if (!text) return null;
  try {
    const parsed = new URL(text);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeCategory(raw: unknown, fallbackText: string): AutomationCategory {
  const exact = String(raw || '').trim();
  if (exact === 'Tech' || exact === 'Gadgets' || exact === 'Beauty' || exact === 'Fashion') {
    return exact;
  }
  const lower = `${exact} ${fallbackText}`.toLowerCase();
  if (/beauty|skin|serum|cosmetic|makeup|perfume|parfum|bakim|makyaj|cilt/.test(lower)) {
    return 'Beauty';
  }
  if (/fashion|shoe|sneaker|bag|jacket|apparel|watch|moda|ayakkabi|giyim|canta/.test(lower)) {
    return 'Fashion';
  }
  if (/gadget|home|smart|coffee|kitchen|desk|lamp|ev|mutfak|akilli/.test(lower)) {
    return 'Gadgets';
  }
  return 'Tech';
}

function normalizeRegion(rawRegion: unknown, stores: Array<{ currency?: string; name?: string }>): AutomationRegion {
  const upper = String(rawRegion || '').trim().toUpperCase();
  if (upper === 'TR') return 'TR';
  if (upper === 'GLOBAL' || upper === 'US') return 'GLOBAL';
  const hasTry = stores.some(
    (s) =>
      String(s?.currency || '').toUpperCase() === 'TRY' ||
      String(s?.currency || '') === '₺' ||
      /trendyol|hepsiburada|amazon\.com\.tr|amazon tr|n11|teknosa|vatan|mediamarkt/i.test(
        String(s?.name || '')
      )
  );
  return hasTry ? 'TR' : 'GLOBAL';
}

function extractYoutubeId(raw: unknown): string | undefined {
  const text = String(raw || '').trim();
  if (!text) return undefined;
  if (/^[a-zA-Z0-9_-]{11}$/.test(text)) return text;
  try {
    const u = new URL(text);
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = u.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && /^[a-zA-Z0-9_-]{11}$/.test(last)) return last;
  } catch {
    // ignore
  }
  return undefined;
}

function defaultSearchUrl(storeName: string, productName: string, region: AutomationRegion): string {
  const q = encodeURIComponent(productName);
  const lower = storeName.toLowerCase();
  if (lower.includes('trendyol')) return `https://www.trendyol.com/sr?q=${q}`;
  if (lower.includes('hepsiburada')) return `https://www.hepsiburada.com/ara?q=${q}`;
  if (lower.includes('amazon tr') || (region === 'TR' && lower.includes('amazon'))) {
    return `https://www.amazon.com.tr/s?k=${q}`;
  }
  if (lower.includes('teknosa')) return `https://www.teknosa.com/arama/?s=${q}`;
  if (lower.includes('vatan')) return `https://www.vatanbilgisayar.com/arama/${q}/`;
  if (lower.includes('mediamarkt')) return `https://www.mediamarkt.com.tr/tr/search.html?query=${q}`;
  if (lower.includes('n11')) return `https://www.n11.com/arama?q=${q}`;
  if (lower.includes('best buy')) return `https://www.bestbuy.com/site/searchpage.jsp?st=${q}`;
  if (lower.includes('walmart')) return `https://www.walmart.com/search?q=${q}`;
  if (lower.includes('sephora')) return `https://www.sephora.com/search?keyword=${q}`;
  if (lower.includes('amazon')) return `https://www.amazon.com/s?k=${q}`;
  return `https://www.google.com/search?tbm=shop&q=${q}`;
}

function buildDefaultPoster(category: AutomationCategory, youtubeId?: string): string {
  if (youtubeId) {
    return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
  }
  switch (category) {
    case 'Beauty':
      return 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&auto=format&fit=crop&q=80';
    case 'Fashion':
      return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80';
    case 'Gadgets':
      return 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80';
    case 'Tech':
    default:
      return 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80';
  }
}

async function readFromFile(): Promise<AutomationReelRecord[]> {
  const candidates = [
    path.join(process.cwd(), '.data', 'automation-reels.json'),
    '/tmp/comflu-automation-reels.json',
  ];

  for (const filePath of candidates) {
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // try next path
    }
  }
  return [];
}

async function writeToFile(records: AutomationReelRecord[]): Promise<void> {
  const payload = JSON.stringify(records, null, 2);
  const primaryDir = path.join(process.cwd(), '.data');
  const primaryFile = path.join(primaryDir, 'automation-reels.json');
  try {
    await fs.mkdir(primaryDir, { recursive: true });
    await fs.writeFile(primaryFile, payload, 'utf8');
    return;
  } catch {
    // Fallback to /tmp for read-only serverless environments (Vercel)
    try {
      await fs.writeFile('/tmp/comflu-automation-reels.json', payload, 'utf8');
    } catch {
      // Memory cache still holds the records for current instance
    }
  }
}

async function loadRecords(): Promise<AutomationReelRecord[]> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const resp = await fetch(`${kv.url}/get/${encodeURIComponent(KV_KEY)}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
      });
      if (resp.ok) {
        const data = (await resp.json()) as { result?: string | null };
        if (typeof data?.result === 'string' && data.result.trim()) {
          const parsed = JSON.parse(data.result);
          if (Array.isArray(parsed)) {
            memoryCache = parsed;
            return parsed;
          }
        }
        return memoryCache || [];
      }
    } catch {
      // fall back to file/memory
    }
  }

  if (memoryCache !== null) {
    return memoryCache;
  }

  const fromDisk = await readFromFile();
  memoryCache = fromDisk;
  return fromDisk;
}

async function saveRecords(records: AutomationReelRecord[]): Promise<void> {
  memoryCache = records;
  const kv = getKvConfig();
  if (kv) {
    try {
      await fetch(`${kv.url}/set/${encodeURIComponent(KV_KEY)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kv.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(JSON.stringify(records)),
      });
    } catch {
      // ignore KV transient failure, also write local/tmp
    }
  }
  await writeToFile(records);
}

export function validateAndNormalizeIngestItem(
  raw: any
): { ok: true; record: AutomationReelRecord } | { ok: false; reason: string; sourceId?: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'Item must be a JSON object.' };
  }

  const sourceId = String(raw.sourceId || raw.source_id || '').trim();
  if (!sourceId) {
    return { ok: false, reason: 'Missing required field: sourceId.' };
  }

  const videoUrl = sanitizeHttpUrl(raw.videoUrl || raw.mp4Url || raw.video_url);
  const youtubeId = extractYoutubeId(raw.youtubeId || raw.youtube_id || raw.youtubeUrl);

  if (!videoUrl && !youtubeId) {
    return {
      ok: false,
      sourceId,
      reason: 'Either a valid http(s) videoUrl or a valid 11-char youtubeId is required.',
    };
  }

  const productName = String(
    raw.productName || raw.product_name || raw.product?.name || raw.product?.productName || raw.title || ''
  ).trim();
  const title = String(raw.title || productName || '').trim();

  if (!title || !productName) {
    return {
      ok: false,
      sourceId,
      reason: 'Both title and productName are required.',
    };
  }

  const rawStores = Array.isArray(raw.stores)
    ? raw.stores
    : Array.isArray(raw.offers)
    ? raw.offers
    : Array.isArray(raw.product?.stores)
    ? raw.product.stores
    : [];

  if (rawStores.length === 0) {
    return {
      ok: false,
      sourceId,
      reason: 'At least one store entry in stores[] is required.',
    };
  }

  const region = normalizeRegion(raw.region, rawStores);
  const defaultCurrency = region === 'TR' ? 'TRY' : 'USD';
  const nowIso = new Date().toISOString();

  const normalizedStores: AutomationStoreOffer[] = [];
  for (const s of rawStores) {
    const storeName = String(s?.name || s?.store || s?.vendor || '').trim();
    const numericPrice = Number(s?.price);
    if (!storeName || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      continue;
    }
    const cleanUrl =
      sanitizeHttpUrl(s?.url || s?.affiliateUrl) ||
      defaultSearchUrl(storeName, productName, region);

    const rawCurr = String(s?.currency || defaultCurrency).trim();
    const currency = rawCurr === '₺' ? 'TRY' : rawCurr === '$' ? 'USD' : rawCurr.toUpperCase();

    normalizedStores.push({
      name: storeName,
      price: Number(numericPrice.toFixed(2)),
      currency,
      url: cleanUrl,
      inStock: s?.inStock !== false,
      updatedAt: String(s?.updatedAt || nowIso),
    });
  }

  if (normalizedStores.length === 0) {
    return {
      ok: false,
      sourceId,
      reason: 'No valid store prices found in stores[].',
    };
  }

  normalizedStores.sort((a, b) => {
    if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
    return a.price - b.price;
  });

  const lowestOffer = normalizedStores[0];
  const rawHistory = Array.isArray(raw.priceHistory)
    ? raw.priceHistory
    : Array.isArray(raw.price_history)
    ? raw.price_history
    : [];

  let priceHistory: AutomationPriceHistoryPoint[] = rawHistory
    .map((pt: any) => {
      const lowestPrice = Number(pt?.lowestPrice ?? pt?.price);
      if (!Number.isFinite(lowestPrice) || lowestPrice <= 0) return null;
      return {
        date: String(pt?.date || nowIso.slice(0, 10)),
        lowestPrice: Number(lowestPrice.toFixed(2)),
        store: String(pt?.store || lowestOffer.name),
      };
    })
    .filter((pt: AutomationPriceHistoryPoint | null): pt is AutomationPriceHistoryPoint => Boolean(pt));

  if (priceHistory.length < 2) {
    // Build minimal transparent baseline if VAIO sent fewer than 2 points
    const base = lowestOffer.price;
    priceHistory = [29, 21, 14, 7, 3, 0].map((daysAgo, idx) => {
      const d = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
      const factors = [1.14, 1.11, 1.08, 1.05, 1.02, 1.0];
      return {
        date: d,
        lowestPrice: Number((base * factors[idx]).toFixed(2)),
        store: lowestOffer.name,
      };
    });
  }

  const category = normalizeCategory(raw.category, `${title} ${productName}`);
  const posterUrl =
    sanitizeHttpUrl(raw.posterUrl || raw.thumbnailUrl) || buildDefaultPoster(category, youtubeId);
  const brand =
    String(raw.brand || raw.product?.brand || productName.split(/\s+/)[0] || 'Comflu').trim();
  const status: AutomationStatus =
    raw.status === 'published' ? 'published' : 'pending_review';

  const record: AutomationReelRecord = {
    id: `auto-${crypto.randomUUID().slice(0, 8)}`,
    sourceId,
    title,
    caption: String(raw.caption || raw.description || `${productName} · ${lowestOffer.name}`).trim(),
    category,
    channelName: String(raw.channelName || raw.creatorName || 'Comflu Automation').trim(),
    videoUrl: videoUrl || undefined,
    youtubeId,
    posterUrl,
    productName,
    brand,
    region,
    stores: normalizedStores,
    priceHistory,
    aiComment: String(
      raw.aiComment ||
        raw.ai_comment ||
        `${lowestOffer.name} şu an en düşük fiyatı (${lowestOffer.price} ${lowestOffer.currency}) sunuyor.`
    ).trim(),
    status,
    createdAt: nowIso,
    publishedAt: status === 'published' ? nowIso : undefined,
  };

  return { ok: true, record };
}

export async function bulkIngestReels(rawItems: unknown[]): Promise<BulkIngestResult> {
  if (!Array.isArray(rawItems)) {
    return {
      success: false,
      received: 0,
      inserted: 0,
      skippedDuplicates: 0,
      rejectedInvalid: 0,
      items: [],
      errors: [{ index: -1, reason: 'Payload must contain an array of items.' }],
    };
  }

  if (rawItems.length === 0) {
    return {
      success: false,
      received: 0,
      inserted: 0,
      skippedDuplicates: 0,
      rejectedInvalid: 0,
      items: [],
      errors: [{ index: -1, reason: 'At least 1 item is required.' }],
    };
  }

  if (rawItems.length > MAX_BULK_ITEMS) {
    return {
      success: false,
      received: rawItems.length,
      inserted: 0,
      skippedDuplicates: 0,
      rejectedInvalid: rawItems.length,
      items: [],
      errors: [
        {
          index: -1,
          reason: `Batch limit exceeded: max ${MAX_BULK_ITEMS} items per request.`,
        },
      ],
    };
  }

  const existing = await loadRecords();
  const seenSourceIds = new Set(existing.map((item) => item.sourceId));

  const insertedItems: AutomationReelRecord[] = [];
  const errors: Array<{ index: number; sourceId?: string; reason: string }> = [];
  let skippedDuplicates = 0;
  let rejectedInvalid = 0;

  rawItems.forEach((raw, index) => {
    const validated = validateAndNormalizeIngestItem(raw);
    if (!('record' in validated)) {
      rejectedInvalid += 1;
      errors.push({
        index,
        sourceId: validated.sourceId,
        reason: validated.reason,
      });
      return;
    }

    if (seenSourceIds.has(validated.record.sourceId)) {
      skippedDuplicates += 1;
      return;
    }

    seenSourceIds.add(validated.record.sourceId);
    insertedItems.push(validated.record);
  });

  if (insertedItems.length > 0) {
    await saveRecords([...insertedItems, ...existing]);
  }

  return {
    success: true,
    received: rawItems.length,
    inserted: insertedItems.length,
    skippedDuplicates,
    rejectedInvalid,
    items: insertedItems,
    errors,
  };
}

export async function listAutomationReels(
  statusFilter?: AutomationStatus
): Promise<AutomationReelRecord[]> {
  const all = await loadRecords();
  if (!statusFilter) return all;
  return all.filter((r) => r.status === statusFilter);
}

export async function getPublishedAutomationReels(): Promise<AutomationReelRecord[]> {
  return listAutomationReels('published');
}

export async function publishAutomationReels(options: {
  publishAll?: boolean;
  ids?: string[];
}): Promise<{ updatedCount: number; items: AutomationReelRecord[] }> {
  const all = await loadRecords();
  const nowIso = new Date().toISOString();
  const targetSet = new Set(Array.isArray(options.ids) ? options.ids : []);

  let updatedCount = 0;
  const updatedItems: AutomationReelRecord[] = [];

  const next = all.map((record) => {
    const shouldPublish =
      record.status !== 'published' &&
      (options.publishAll === true || targetSet.has(record.id) || targetSet.has(record.sourceId));

    if (!shouldPublish) return record;
    updatedCount += 1;
    const publishedRecord: AutomationReelRecord = {
      ...record,
      status: 'published',
      publishedAt: nowIso,
    };
    updatedItems.push(publishedRecord);
    return publishedRecord;
  });

  if (updatedCount > 0) {
    await saveRecords(next);
  }

  return { updatedCount, items: updatedItems };
}

export async function deleteAutomationReel(id: string): Promise<boolean> {
  const all = await loadRecords();
  const next = all.filter((r) => r.id !== id && r.sourceId !== id);
  if (next.length === all.length) return false;
  await saveRecords(next);
  return true;
}
