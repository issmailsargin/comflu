import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ScanLine,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { analyzeDiscountAuthenticity, formatRegionalPrice } from '../../utils/regionPricing';

interface AdminStoreOffer {
  name: string;
  price: number;
  currency: string;
  url: string;
  inStock: boolean;
  updatedAt: string;
}

interface AdminPriceHistoryPoint {
  date: string;
  lowestPrice: number;
  store: string;
}

interface AdminAutomationItem {
  id: string;
  sourceId: string;
  title: string;
  caption: string;
  category: 'Tech' | 'Gadgets' | 'Beauty' | 'Fashion';
  channelName: string;
  videoUrl?: string;
  youtubeId?: string;
  posterUrl: string;
  productName: string;
  brand: string;
  region: 'TR' | 'GLOBAL';
  stores: AdminStoreOffer[];
  priceHistory: AdminPriceHistoryPoint[];
  aiComment: string;
  status: 'published' | 'pending_review';
  createdAt: string;
  publishedAt?: string;
}

const SESSION_KEY_STORAGE = 'comflu_automation_admin_key_v1';

export const AdminAutomationView: React.FC = () => {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [activeApiKey, setActiveApiKey] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [items, setItems] = useState<AdminAutomationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);
  const [filterTab, setFilterTab] = useState<'pending_review' | 'published' | 'all'>(
    'pending_review'
  );
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const fetchItems = useCallback(
    async (keyToUse: string) => {
      if (!keyToUse) return;
      setLoading(true);
      setAuthError(null);
      try {
        const resp = await fetch('/api/automation/items', {
          headers: {
            Accept: 'application/json',
            'x-api-key': keyToUse,
          },
        });

        if (resp.status === 401) {
          setActiveApiKey('');
          try {
            window.sessionStorage.removeItem(SESSION_KEY_STORAGE);
          } catch {
            // ignore
          }
          const errData = await resp.json().catch(() => ({}));
          setAuthError(
            errData?.error ||
              'Yetkisiz erişim (401): Girdiğiniz x-api-key sunucudaki AUTO_INGEST_API_KEY ile eşleşmiyor.'
          );
          return;
        }

        const data = await resp.json();
        if (!resp.ok || !data?.success) {
          setAuthError(data?.error || 'Kuyruk verisi alınamadı.');
          return;
        }

        setItems(Array.isArray(data.items) ? data.items : []);
      } catch {
        setAuthError('Sunucuya bağlanılamadı. Lütfen tekrar deneyin.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (activeApiKey) {
      void fetchItems(activeApiKey);
    }
  }, [activeApiKey, fetchItems]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      setAuthError('Lütfen AUTO_INGEST_API_KEY değerini girin.');
      return;
    }
    try {
      window.sessionStorage.setItem(SESSION_KEY_STORAGE, trimmed);
    } catch {
      // ignore
    }
    setActiveApiKey(trimmed);
    await fetchItems(trimmed);
  };

  const handleLogout = () => {
    try {
      window.sessionStorage.removeItem(SESSION_KEY_STORAGE);
    } catch {
      // ignore
    }
    setActiveApiKey('');
    setApiKeyInput('');
    setItems([]);
    setAuthError(null);
  };

  const handlePublishSingle = async (id: string) => {
    if (!activeApiKey) return;
    setActionBusyId(id);
    setFeedbackBanner(null);
    try {
      const resp = await fetch('/api/automation/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': activeApiKey,
        },
        body: JSON.stringify({ id }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setFeedbackBanner({
          type: 'error',
          text: data?.error || 'Yayınlama başarısız oldu.',
        });
        return;
      }
      setFeedbackBanner({
        type: 'success',
        text: 'Ürün ve video akışa başarıyla yayınlandı.',
      });
      await fetchItems(activeApiKey);
    } catch {
      setFeedbackBanner({ type: 'error', text: 'Bağlantı hatası.' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handlePublishAll = async () => {
    if (!activeApiKey || pendingCount === 0) return;
    setPublishingAll(true);
    setFeedbackBanner(null);
    try {
      const resp = await fetch('/api/automation/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': activeApiKey,
        },
        body: JSON.stringify({ publishAll: true }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setFeedbackBanner({
          type: 'error',
          text: data?.error || 'Toplu yayınlama başarısız oldu.',
        });
        return;
      }
      setFeedbackBanner({
        type: 'success',
        text: `${data.updatedCount || 0} bekleyen ürün tek tıkla yayına alındı.`,
      });
      await fetchItems(activeApiKey);
    } catch {
      setFeedbackBanner({ type: 'error', text: 'Toplu yayınlama sırasında hata oluştu.' });
    } finally {
      setPublishingAll(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!activeApiKey) return;
    setActionBusyId(id);
    setFeedbackBanner(null);
    try {
      const resp = await fetch(`/api/automation/items?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          'x-api-key': activeApiKey,
        },
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setFeedbackBanner({
          type: 'error',
          text: data?.error || 'Kayıt silinemedi.',
        });
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      setFeedbackBanner({
        type: 'success',
        text: 'Kayıt kuyruktan kaldırıldı.',
      });
    } catch {
      setFeedbackBanner({ type: 'error', text: 'Silme isteği başarısız oldu.' });
    } finally {
      setActionBusyId(null);
    }
  };

  const pendingCount = useMemo(
    () => items.filter((i) => i.status === 'pending_review').length,
    [items]
  );
  const publishedCount = useMemo(
    () => items.filter((i) => i.status === 'published').length,
    [items]
  );

  const visibleItems = useMemo(() => {
    if (filterTab === 'all') return items;
    return items.filter((i) => i.status === filterTab);
  }, [items, filterTab]);

  // Locked Auth Screen
  if (!activeApiKey) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 px-4 py-10 text-slate-950">
        <div className="mx-auto max-w-md">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Comflu Akışına Dön</span>
          </a>

          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-slate-950">
                  Comflu Otomasyon Onay Paneli
                </h1>
                <p className="text-xs text-slate-500">
                  VAIO sunucu kuyruğunu yönetmek için API anahtarınızı girin
                </p>
              </div>
            </div>

            <form onSubmit={handleUnlock} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="automation-api-key"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Otomasyon API Anahtarı (AUTO_INGEST_API_KEY)
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="automation-api-key"
                    type="password"
                    autoComplete="off"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="x-api-key değerini yapıştırın..."
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 font-mono text-xs text-slate-950 outline-none transition-colors focus:border-slate-950 focus:bg-white"
                  />
                </div>
              </div>

              {authError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 text-xs font-semibold text-white transition-colors hover:bg-blue-600 disabled:opacity-50"
              >
                {loading ? 'Doğrulanıyor...' : 'Paneli Aç'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-slate-50 text-slate-950">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Feed</span>
            </a>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-950 text-white">
                <ScanLine className="h-4 w-4" />
              </span>
              <div>
                <h1 className="font-display text-sm font-bold text-slate-950 sm:text-base">
                  Otomasyon Onay Merkezi
                </h1>
                <p className="text-[11px] text-slate-500">/admin-automation · VAIO Bulk Ingest</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchItems(activeApiKey)}
              disabled={loading}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>

            <button
              type="button"
              onClick={handlePublishAll}
              disabled={publishingAll || pendingCount === 0}
              className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>
                {publishingAll
                  ? 'Yayınlanıyor...'
                  : `Tümünü Yayınla (${pendingCount})`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Kilitle / Anahtarı Temizle"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        {/* Stats & Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterTab('pending_review')}
              className={`rounded-xl px-3 py-2 transition-colors ${
                filterTab === 'pending_review'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Onay Bekleyen ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('published')}
              className={`rounded-xl px-3 py-2 transition-colors ${
                filterTab === 'published'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Yayında ({publishedCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`rounded-xl px-3 py-2 transition-colors ${
                filterTab === 'all'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Tümü ({items.length})
            </button>
          </div>

          <div className="font-mono text-xs text-slate-500 tabular-nums">
            Toplam {items.length} kayıt · {pendingCount} onay bekliyor
          </div>
        </div>

        {feedbackBanner && (
          <div
            className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-semibold ${
              feedbackBanner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <span>{feedbackBanner.text}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-[11px] underline"
            >
              Kapat
            </button>
          </div>
        )}

        {/* Queue Grid */}
        {visibleItems.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-500">
              <UploadCloud className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-base font-bold text-slate-950">
              {filterTab === 'pending_review'
                ? 'Onay bekleyen otomasyon içeriği yok'
                : 'Bu görünümde kayıt bulunamadı'}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
              VAIO ev sunucunuz <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">POST /api/automation/bulk-ingest</code>{' '}
              üzerinden dikey video ve mağaza fiyat verisi gönderdiğinde kayıtlar anında burada
              önizlenir.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleItems.map((item) => {
              const sortedStores = [...item.stores].sort((a, b) => a.price - b.price);
              const lowest = sortedStores[0];
              const currency = lowest?.currency === 'TRY' || item.region === 'TR' ? 'TRY' : 'USD';
              const discountInfo = analyzeDiscountAuthenticity(
                lowest?.price || 0,
                item.priceHistory,
                item.region,
                currency
              );
              const isPending = item.status === 'pending_review';
              const isBusy = actionBusyId === item.id;

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* Vertical Video Preview */}
                    <div className="relative h-64 w-full shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 sm:w-40">
                      {item.videoUrl ? (
                        <video
                          src={item.videoUrl}
                          poster={item.posterUrl}
                          controls
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : item.youtubeId ? (
                        <iframe
                          src={`https://www.youtube.com/embed/${item.youtubeId}?rel=0&modestbranding=1&playsinline=1`}
                          title={item.title}
                          allow="autoplay; encrypted-media; picture-in-picture"
                          className="h-full w-full border-0"
                        />
                      ) : (
                        <img
                          src={item.posterUrl}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>

                    {/* Metadata & Store Breakdown */}
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700">
                            <Globe className="h-3 w-3" />
                            <span>{item.region}</span>
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                            {item.category}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 ${
                              isPending
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {isPending ? 'Onay Bekliyor' : 'Yayında'}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">
                          {item.sourceId}
                        </span>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">
                          {item.brand}
                        </p>
                        <h2 className="mt-0.5 line-clamp-2 font-display text-sm font-bold text-slate-950">
                          {item.productName}
                        </h2>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{item.title}</p>
                      </div>

                      {/* AI Comment */}
                      {item.aiComment && (
                        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                          <p className="leading-snug">{item.aiComment}</p>
                        </div>
                      )}

                      {/* Discount Authenticity + 30d Summary */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            discountInfo.status === 'real_discount'
                              ? 'text-emerald-700'
                              : discountInfo.status === 'fake_discount'
                              ? 'text-amber-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {discountInfo.status === 'real_discount' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : discountInfo.status === 'fake_discount' ? (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          ) : null}
                          <span>{discountInfo.badgeText}</span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                          30g Ort: {formatRegionalPrice(discountInfo.avg30d, currency)}
                        </span>
                      </div>

                      {/* Store Prices */}
                      <div className="space-y-1.5">
                        {sortedStores.slice(0, 4).map((s, sIdx) => (
                          <div
                            key={`${item.id}-${s.name}-${sIdx}`}
                            className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs ${
                              sIdx === 0
                                ? 'border-emerald-200 bg-emerald-50/50'
                                : 'border-slate-100 bg-slate-50/50'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="truncate font-semibold text-slate-900">
                                {s.name}
                              </span>
                              {!s.inStock && (
                                <span className="text-[10px] font-medium text-rose-600">
                                  Stok Yok
                                </span>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="font-mono font-bold tabular-nums text-slate-950">
                                {formatRegionalPrice(s.price, s.currency)}
                              </span>
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${s.name} link`}
                                className="text-slate-400 hover:text-slate-950"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => void handleDeleteItem(item.id)}
                      disabled={isBusy}
                      className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Sil</span>
                    </button>

                    {isPending && (
                      <button
                        type="button"
                        onClick={() => void handlePublishSingle(item.id)}
                        disabled={isBusy}
                        className="flex h-9 items-center gap-1.5 rounded-xl bg-slate-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isBusy ? 'Yayınlanıyor...' : 'Yayınla'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
