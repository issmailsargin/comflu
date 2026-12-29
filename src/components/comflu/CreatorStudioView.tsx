import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  DollarSign,
  ExternalLink,
  Eye,
  Film,
  Link2,
  Loader2,
  MousePointerClick,
  ScanLine,
  ScanSearch,
  Sparkles,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import {
  cleanProductTitle,
  getDefaultPosterForCategory,
  getDefaultPriceForCategory,
  inferCategoryFromFilename,
  parseFilenameToProductMeta,
} from '../../services/videoFeedService';
import { findCanonicalProductSpec } from '../../data/productCatalog';
import { persistReelGlobally } from '../../services/reelsPersistenceService';
import { ReelCategory, StoreName } from '../../types/commerce';
import {
  buildStoreSearchUrl,
  canonicalizeProductTitle,
  formatCompactCount,
  formatUSD,
  generateStoreOffersForPrice,
  getRetailersForCategory,
  validateRealisticPrice,
} from '../../utils/pricing';
import {
  extractYouTubeVideoId,
  fetchYouTubeOEmbedMeta,
  getYouTubeThumbnailUrl,
} from '../../utils/youtube';

const SILKY_EASE = [0.22, 1, 0.36, 1] as const;

const CATEGORY_LABELS_TR: Record<ReelCategory, string> = {
  Tech: 'Teknoloji',
  Fashion: 'Moda',
  Beauty: 'Güzellik',
  Gadgets: 'Ev & Yaşam',
};

const ALL_CATEGORIES: ReelCategory[] = ['Tech', 'Fashion', 'Beauty', 'Gadgets'];

interface AutoDetectedPreview {
  youtubeId?: string;
  videoUrl?: string;
  posterUrl: string;
  productName: string;
  channelName: string;
  category: ReelCategory;
  store: StoreName;
  price: number;
  createdAt: string;
}

function resolvePrimaryStore(
  category: ReelCategory,
  productName: string,
  fallback?: StoreName
): StoreName {
  const allowed = getRetailersForCategory(category, productName);
  if (fallback && allowed.includes(fallback)) return fallback;
  return allowed[0] || 'Amazon';
}

export const CreatorStudioView: React.FC = () => {
  const {
    state,
    creatorMetrics,
    publishCreatorVideo,
    deleteCreatorVideo,
    openVideoInFeed,
    pushToast,
  } = useComflu();

  const [sourceTab, setSourceTab] = useState<'youtube' | 'gallery'>('youtube');
  const [urlInput, setUrlInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanStageText, setScanStageText] = useState('');
  const [confirmedPreview, setConfirmedPreview] = useState<AutoDetectedPreview | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Optional collapsed "İstersen düzenle" overrides (never required, never blocks 1-click publish)
  const [showOptionalEdit, setShowOptionalEdit] = useState(false);
  const [optionalName, setOptionalName] = useState('');
  const [optionalCategory, setOptionalCategory] = useState<'auto' | ReelCategory>('auto');

  const launchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current) {
        window.clearTimeout(launchTimerRef.current);
      }
    };
  }, []);

  const detectedYtId = extractYouTubeVideoId(urlInput);

  const finalizeAndPublish = async (detected: AutoDetectedPreview) => {
    const validatedPrice = validateRealisticPrice(
      detected.productName,
      detected.category,
      detected.price
    );
    const cleanPrimaryStore = resolvePrimaryStore(
      detected.category,
      detected.productName,
      detected.store
    );
    const finalPreview: AutoDetectedPreview = {
      ...detected,
      price: validatedPrice,
      store: cleanPrimaryStore,
    };

    setConfirmedPreview(finalPreview);
    setScanStageText('Ürün eşleştirildi! Kalıcı olarak yayınlanıyor...');

    // Persist globally to Cloudflare Pages KV (/api/reels) for YouTube Shorts
    if (finalPreview.youtubeId) {
      const storeOffers = generateStoreOffersForPrice(
        finalPreview.productName,
        finalPreview.price,
        `kv-${finalPreview.youtubeId}`,
        finalPreview.category,
        finalPreview.store
      );
      await persistReelGlobally({
        youtube_id: finalPreview.youtubeId,
        product_name: finalPreview.productName,
        brand: finalPreview.productName.split(/\s+/)[0] || 'Comflu',
        category: finalPreview.category,
        creator_name: finalPreview.channelName,
        description: `${finalPreview.productName} için doğrulanmış ABD mağazaları USD fiyat karşılaştırması.`,
        price_usd: finalPreview.price,
        stores: storeOffers.map((offer) => ({
          name: offer.store,
          price_usd: offer.price,
          url: offer.url,
          in_stock: offer.inStock,
        })),
      });
    }

    const created = publishCreatorVideo({
      youtubeId: finalPreview.youtubeId,
      videoUrl: finalPreview.videoUrl,
      posterUrl: finalPreview.posterUrl,
      title: finalPreview.productName,
      channelName: finalPreview.channelName,
      category: finalPreview.category,
      productName: finalPreview.productName,
      matchType: 'Exact Match',
      store: finalPreview.store,
      price: finalPreview.price,
      storeUrl: buildStoreSearchUrl(finalPreview.store, finalPreview.productName),
      isAffiliateSponsored: false,
    });

    // Sleek animated confirmation, then jump straight into the live Reels feed playing it
    if (launchTimerRef.current) window.clearTimeout(launchTimerRef.current);
    launchTimerRef.current = window.setTimeout(() => {
      setIsAnalyzing(false);
      setConfirmedPreview(null);
      setUrlInput('');
      setOptionalName('');
      setOptionalCategory('auto');
      setShowOptionalEdit(false);
      openVideoInFeed(created.id);
    }, 950);
  };

  const handleOneClickYouTubePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAnalyzing) return;

    const ytId = extractYouTubeVideoId(urlInput);
    if (!ytId) {
      setErrorMsg('Lütfen geçerli bir YouTube Shorts linki yapıştırın.');
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    setConfirmedPreview(null);
    setScanStageText('Video bilgileri ve ürün modeli otomatik algılanıyor...');

    try {
      const meta = await fetchYouTubeOEmbedMeta(ytId, 2800);
      const rawTitle = meta?.title || '';
      const rawChannel = meta?.authorName || 'Comflu İçerik Üreticisi';
      const spec = findCanonicalProductSpec(`${rawTitle} ${rawChannel}`);

      const cleanedFallback = cleanProductTitle(rawTitle);
      const detectedName = optionalName.trim()
        ? canonicalizeProductTitle(optionalName.trim())
        : spec?.canonicalName ||
          (cleanedFallback ? canonicalizeProductTitle(cleanedFallback) : 'Öne Çıkan Ürün');

      const resolvedCategory: ReelCategory =
        optionalCategory !== 'auto'
          ? optionalCategory
          : spec?.category || inferCategoryFromFilename(`${rawTitle} ${detectedName}`);

      const basePrice = spec?.typicalUSD ?? getDefaultPriceForCategory(resolvedCategory, 0);
      const validatedPrice = validateRealisticPrice(
        spec?.canonicalName || detectedName,
        resolvedCategory,
        basePrice
      );
      const primaryStore = resolvePrimaryStore(
        resolvedCategory,
        detectedName,
        spec?.primaryStore
      );

      await finalizeAndPublish({
        youtubeId: ytId,
        posterUrl: meta?.thumbnailUrl || getYouTubeThumbnailUrl(ytId),
        productName: detectedName,
        channelName: rawChannel,
        category: resolvedCategory,
        store: primaryStore,
        price: validatedPrice,
        createdAt: new Date().toISOString(),
      });
    } catch {
      const fallbackCat: ReelCategory =
        optionalCategory !== 'auto' ? optionalCategory : 'Tech';
      const fallbackName = optionalName.trim()
        ? canonicalizeProductTitle(optionalName.trim())
        : 'Öne Çıkan Teknoloji Ürünü';
      const validatedPrice = validateRealisticPrice(
        fallbackName,
        fallbackCat,
        getDefaultPriceForCategory(fallbackCat, 0)
      );

      await finalizeAndPublish({
        youtubeId: ytId,
        posterUrl: getYouTubeThumbnailUrl(ytId),
        productName: fallbackName,
        channelName: 'Comflu İçerik Üreticisi',
        category: fallbackCat,
        store: resolvePrimaryStore(fallbackCat, fallbackName),
        price: validatedPrice,
        createdAt: new Date().toISOString(),
      });
    }
  };

  const handleGalleryVideoPicked = (files: FileList | null) => {
    if (!files || files.length === 0 || isAnalyzing) return;
    const file = Array.from(files).find(
      (f) => f.type.startsWith('video/') || /\.(mp4|mov|webm|m4v)$/i.test(f.name)
    );
    if (!file) {
      pushToast('Video Seçin', 'Lütfen galeriden bir video dosyası seçin.', 'default');
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    setConfirmedPreview(null);
    setScanStageText('Video taranıyor ve ürün fiyatı hesaplanıyor...');

    const objectUrl = URL.createObjectURL(file);
    const parsed = parseFilenameToProductMeta(file.name);
    const spec = findCanonicalProductSpec(`${file.name} ${parsed.productName}`);

    const detectedName = optionalName.trim()
      ? canonicalizeProductTitle(optionalName.trim())
      : spec?.canonicalName || canonicalizeProductTitle(parsed.productName);
    const resolvedCategory: ReelCategory =
      optionalCategory !== 'auto' ? optionalCategory : spec?.category || parsed.category;
    const validatedPrice = validateRealisticPrice(
      spec?.canonicalName || detectedName,
      resolvedCategory,
      spec?.typicalUSD ?? getDefaultPriceForCategory(resolvedCategory, 0)
    );
    const primaryStore = resolvePrimaryStore(resolvedCategory, detectedName, spec?.primaryStore);

    window.setTimeout(() => {
      void finalizeAndPublish({
        videoUrl: objectUrl,
        posterUrl: getDefaultPosterForCategory(resolvedCategory),
        productName: detectedName,
        channelName: 'Comflu İçerik Üreticisi',
        category: resolvedCategory,
        store: primaryStore,
        price: validatedPrice,
        createdAt: new Date().toISOString(),
      });
    }, 350);
  };

  return (
    <div className="h-[100dvh] min-h-[100dvh] w-full overflow-y-auto overscroll-contain bg-[#F5F5F7] px-4 pb-28 pt-20 text-[#0B0B0F] transition-colors duration-250 dark:bg-[#070709] dark:text-white sm:px-6 md:pt-8">
      <div className="mx-auto max-w-3xl space-y-6 pb-8">
        {/* Minimal Header */}
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-[#0B0B0F] dark:text-white">
            İçerik Stüdyosu
          </h1>
          <p className="text-xs leading-relaxed text-[#52525B] dark:text-[#9CA3AF]">
            Form doldurmadan tek tıkla yayınla. YouTube Shorts bağlantısını yapıştır; Comflu
            ürünü, kategoriyi ve doğrulanmış ABD mağaza fiyatlarını otomatik eşleştirsin.
          </p>
        </div>

        {/* 1-Click Zero-Effort Glass Publisher Card */}
        <section className="relative overflow-hidden rounded-[28px] border border-black/[0.08] bg-white/95 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)] backdrop-blur-xl transition-colors duration-250 dark:border-white/[0.1] dark:bg-[#111216]/95 dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] sm:p-7">
          {/* Segmented Source Switcher: YouTube Shorts Link vs Local Gallery Video */}
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-black/[0.06] bg-[#F5F5F7] p-1 dark:border-white/[0.08] dark:bg-[#070709]">
            <button
              type="button"
              onClick={() => {
                setSourceTab('youtube');
                setErrorMsg(null);
              }}
              className={`flex h-10 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all duration-200 ease-comflu ${
                sourceTab === 'youtube'
                  ? 'bg-white text-[#0B0B0F] shadow-xs dark:bg-[#1C1E26] dark:text-white'
                  : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Youtube className="h-4 w-4 text-red-500" />
              <span className="whitespace-nowrap">YouTube Shorts Linki</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSourceTab('gallery');
                setErrorMsg(null);
              }}
              className={`flex h-10 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all duration-200 ease-comflu ${
                sourceTab === 'gallery'
                  ? 'bg-white text-[#0B0B0F] shadow-xs dark:bg-[#1C1E26] dark:text-white'
                  : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Film className="h-4 w-4 text-[#2563EB] dark:text-[#3B82F6]" />
              <span className="whitespace-nowrap">Galeriden Video Seç</span>
            </button>
          </div>

          {/* Animated AI Auto-Detection Confirmation State */}
          <AnimatePresence mode="wait">
            {isAnalyzing ? (
              <motion.div
                key="analyzing-state"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.24, ease: SILKY_EASE }}
                className="flex flex-col items-center justify-center rounded-2xl border border-[#2563EB]/25 bg-[#EEF4FF]/70 px-5 py-8 text-center dark:border-[#3B82F6]/30 dark:bg-[#2563EB]/10"
              >
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-[0_10px_30px_rgba(37,99,235,0.38)]">
                  {confirmedPreview ? (
                    <CheckCircle2 className="h-7 w-7" />
                  ) : (
                    <ScanLine className="h-7 w-7 animate-pulse" />
                  )}
                </div>

                <h2 className="mt-4 font-display text-base font-bold text-[#0B0B0F] dark:text-white">
                  {confirmedPreview ? 'Otomatik Algılandı & Yayınlandı!' : 'AI Ürün Taraması Sürüyor'}
                </h2>
                <p className="mt-1 text-xs text-[#52525B] dark:text-[#9CA3AF]">{scanStageText}</p>

                {confirmedPreview && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-black/[0.08] bg-white px-4 py-2.5 text-xs shadow-xs dark:border-white/[0.1] dark:bg-[#111216]"
                  >
                    <span className="font-bold text-[#0B0B0F] dark:text-white">
                      {confirmedPreview.productName}
                    </span>
                    <span className="text-black/25 dark:text-white/25" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-bold text-[#059669] dark:text-[#10B981]">
                      {formatUSD(confirmedPreview.price)}
                    </span>
                    <span className="text-black/25 dark:text-white/25" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
                      {CATEGORY_LABELS_TR[confirmedPreview.category]}
                    </span>
                  </motion.div>
                )}
              </motion.div>
            ) : sourceTab === 'youtube' ? (
              <motion.form
                key="youtube-form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: SILKY_EASE }}
                onSubmit={handleOneClickYouTubePublish}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="comflu-shorts-url"
                    className="mb-2 block text-xs font-semibold text-[#0B0B0F] dark:text-white"
                  >
                    YouTube Shorts Linkini Yapıştır
                  </label>
                  <div className="relative">
                    <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B] dark:text-[#9CA3AF]" />
                    <input
                      id="comflu-shorts-url"
                      type="url"
                      inputMode="url"
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="https://www.youtube.com/shorts/..."
                      className="h-13 w-full rounded-2xl border border-black/[0.1] bg-[#F5F5F7] pl-11 pr-4 text-sm text-[#0B0B0F] placeholder:text-[#71717A] outline-none transition-all focus:border-[#2563EB] focus:bg-white dark:border-white/[0.12] dark:bg-[#0B0C10] dark:text-white dark:placeholder:text-white/35 dark:focus:border-[#3B82F6] dark:focus:bg-[#0F1117]"
                    />
                  </div>

                  {detectedYtId && (
                    <div className="mt-2.5 flex items-center gap-3 rounded-2xl border border-black/[0.07] bg-[#F8F9FB] p-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                      <img
                        src={getYouTubeThumbnailUrl(detectedYtId)}
                        alt="YouTube Shorts önizleme"
                        referrerPolicy="no-referrer"
                        className="h-14 w-10 shrink-0 rounded-xl bg-black object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#0B0B0F] dark:text-white">
                          YouTube Shorts algılandı
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                          Başlık, kanal, ürün ve ABD mağaza fiyatları otomatik çekilecek.
                        </p>
                      </div>
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669] dark:text-[#10B981]" />
                    </div>
                  )}

                  {errorMsg && (
                    <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                      {errorMsg}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!urlInput.trim()}
                  className="btn-sheen flex h-13 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#0B1226] px-5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(11,18,38,0.22)] transition-all duration-200 ease-comflu hover:bg-[#2563EB] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#2563EB] dark:shadow-[0_10px_28px_rgba(37,99,235,0.35)] dark:hover:bg-[#3B82F6]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Otomatik Algıla &amp; Kalıcı Yayınla</span>
                </button>

                {/* Optional Collapsed Adjustment Toggle (never required, never blocks 1-click publish) */}
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowOptionalEdit((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52525B] transition-colors hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white"
                  >
                    <span>İstersen düzenle</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        showOptionalEdit ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {showOptionalEdit && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: SILKY_EASE }}
                        className="overflow-hidden text-left"
                      >
                        <div className="mt-3 space-y-3 rounded-2xl border border-black/[0.07] bg-[#F5F5F7] p-3.5 dark:border-white/[0.08] dark:bg-[#0B0C10]">
                          <input
                            type="text"
                            value={optionalName}
                            onChange={(e) => setOptionalName(e.target.value)}
                            placeholder="Özel ürün adı (isteğe bağlı, boş bırakırsan otomatik)"
                            className="h-10 w-full rounded-xl border border-black/[0.09] bg-white px-3 text-xs text-[#0B0B0F] placeholder:text-[#71717A] outline-none focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#111216] dark:text-white dark:placeholder:text-white/35"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setOptionalCategory('auto')}
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                optionalCategory === 'auto'
                                  ? 'bg-[#0B1226] text-white dark:bg-white dark:text-[#070709]'
                                  : 'bg-white text-[#52525B] hover:text-[#0B0B0F] dark:bg-white/[0.05] dark:text-[#9CA3AF]'
                              }`}
                            >
                              Otomatik
                            </button>
                            {ALL_CATEGORIES.map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setOptionalCategory(cat)}
                                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                  optionalCategory === cat
                                    ? 'bg-[#0B1226] text-white dark:bg-white dark:text-[#070709]'
                                    : 'bg-white text-[#52525B] hover:text-[#0B0B0F] dark:bg-white/[0.05] dark:text-[#9CA3AF]'
                                }`}
                              >
                                {CATEGORY_LABELS_TR[cat]}
                              </button>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="gallery-picker"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: SILKY_EASE }}
              >
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleGalleryVideoPicked(e.dataTransfer.files);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-5 py-10 text-center transition-all ${
                    isDragging
                      ? 'border-[#2563EB] bg-[#2563EB]/10 dark:border-[#3B82F6] dark:bg-[#2563EB]/15'
                      : 'border-black/[0.12] bg-[#F5F5F7] hover:border-[#2563EB]/60 hover:bg-[#EEF4FF]/60 dark:border-white/[0.14] dark:bg-[#0B0C10] dark:hover:border-[#3B82F6]/60'
                  }`}
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
                    {isAnalyzing ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Upload className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#0B0B0F] dark:text-white">
                      Telefon / iPad Galerisinden Video Seç
                    </p>
                    <p className="mt-1 text-xs text-[#52525B] dark:text-[#9CA3AF]">
                      Seçtiğin video anında taranır ve canlı Reels akışının başında oynatılır.
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      handleGalleryVideoPicked(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Compact Creator Metrics Strip */}
        <section
          aria-label="İçerik Metrikleri"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 dark:border-white/[0.09] dark:bg-[#111216]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
              <span>Toplam İzlenme</span>
              <Eye className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#3B82F6]" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-[#0B0B0F] dark:text-white">
              {formatCompactCount(creatorMetrics.totalViews)}
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 dark:border-white/[0.09] dark:bg-[#111216]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
              <span>Ürün Taraması</span>
              <ScanSearch className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#3B82F6]" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-[#0B0B0F] dark:text-white">
              {formatCompactCount(creatorMetrics.productScans)}
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 dark:border-white/[0.09] dark:bg-[#111216]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
              <span>Mağaza Tıklaması</span>
              <MousePointerClick className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-[#0B0B0F] dark:text-white">
              {formatCompactCount(creatorMetrics.storeClicks)}
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 dark:border-white/[0.09] dark:bg-[#111216]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
              <span>Tahmini Gelir</span>
              <DollarSign className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-[#059669] dark:text-[#10B981]">
              ${creatorMetrics.estimatedRevenue.toFixed(2)}
            </p>
          </div>
        </section>

        {/* Published Videos Manager (100% Turkish categories, strictly USD $) */}
        <section className="rounded-3xl border border-black/[0.08] bg-white p-5 dark:border-white/[0.09] dark:bg-[#111216] sm:p-6">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B0B0F] dark:text-white">
                Yayınlanan Videoların
              </h2>
              <p className="text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                Canlı Reels akışına eklediğin videolar burada listelenir.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#52525B] dark:text-[#9CA3AF]">
              {state.creatorVideos.length} video
            </span>
          </div>

          {state.creatorVideos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/[0.12] bg-[#F5F5F7] px-4 py-8 text-center dark:border-white/[0.12] dark:bg-[#0B0C0F]">
              <p className="text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                Henüz video yayınlamadın
              </p>
              <p className="mt-1 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                Yukarıya bir YouTube Shorts linki yapıştırıp tek tıkla ilk videonu ekle.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.creatorVideos.map((item) => {
                const categoryTR = CATEGORY_LABELS_TR[item.category] || 'Teknoloji';
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-2xl border border-black/[0.08] bg-[#F8F9FB] p-3 dark:border-white/[0.08] dark:bg-[#16181E] sm:flex-row sm:items-center"
                  >
                    {item.youtubeId ? (
                      <img
                        src={item.posterUrl || getYouTubeThumbnailUrl(item.youtubeId)}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-20 w-full shrink-0 rounded-xl border border-black/[0.08] bg-black object-cover dark:border-white/[0.1] sm:h-16 sm:w-24"
                      />
                    ) : (
                      <video
                        src={item.videoUrl}
                        muted
                        loop
                        autoPlay
                        playsInline
                        disablePictureInPicture
                        preload="metadata"
                        {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
                        className="h-20 w-full shrink-0 rounded-xl border border-black/[0.08] bg-black object-cover dark:border-white/[0.1] sm:h-16 sm:w-24"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                        <span className="font-semibold text-[#0B0B0F] dark:text-white">
                          {categoryTR}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-bold text-[#059669] dark:text-[#10B981]">
                          {formatUSD(item.price)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.store}</span>
                      </div>

                      <p className="mt-1 truncate text-xs font-bold text-[#0B0B0F] dark:text-white">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                        {item.channelName}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openVideoInFeed(item.id)}
                        className="ease-comflu inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B1226] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
                      >
                        <span>Akışta Aç</span>
                        <ExternalLink className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCreatorVideo(item.id)}
                        aria-label={`Sil: ${item.productName}`}
                        className="ease-comflu inline-flex h-9 items-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 active:scale-[0.96] dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Sil</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
