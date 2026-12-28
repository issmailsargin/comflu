import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Eye,
  Film,
  Link2,
  Loader2,
  MousePointerClick,
  ScanSearch,
  Sparkles,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import { PublishCreatorVideoInput, useComflu } from '../../store/ComfluContext';
import {
  cleanProductTitle,
  getDefaultPosterForCategory,
  getDefaultPriceForCategory,
  inferCategoryFromFilename,
  parseFilenameToProductMeta,
} from '../../services/videoFeedService';
import { ReelCategory, StoreName } from '../../types/commerce';
import {
  buildStoreSearchUrl,
  enforceRealisticUSDPrice,
  formatCompactCount,
  formatMatchTypeTR,
  formatUSD,
} from '../../utils/pricing';
import {
  buildMaskedYouTubeEmbedUrl,
  extractYouTubeVideoId,
  fetchYouTubeOEmbedMeta,
  getYouTubeThumbnailUrl,
  isDirectMp4Url,
} from '../../utils/youtube';

const CATEGORIES: ReelCategory[] = ['Tech', 'Gadgets', 'Beauty', 'Fashion'];
const BULK_CATEGORIES: Array<'Auto' | ReelCategory> = ['Auto', 'Tech', 'Gadgets', 'Beauty', 'Fashion'];
const STORE_OPTIONS: StoreName[] = ['Amazon', 'Best Buy', 'Walmart'];

const SAMPLE_BULK_LINKS = [
  'https://www.youtube.com/shorts/RwjB3t24Wpo',
  'https://www.youtube.com/shorts/xVQfeNAV_QA',
  'https://www.youtube.com/shorts/UWxv1LDw2AI',
  'https://www.youtube.com/shorts/yLirqzyT7cM',
  'https://www.youtube.com/shorts/B60AR62ePXA',
].join('\n');

interface ParsedBulkLine {
  raw: string;
  youtubeId?: string;
  mp4Url?: string;
}

function parseBulkLines(rawText: string): ParsedBulkLine[] {
  const lines = rawText
    .split(/[\n\r]+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const results: ParsedBulkLine[] = [];

  for (const line of lines) {
    const ytId = extractYouTubeVideoId(line);
    if (ytId) {
      if (!seen.has(`yt:${ytId}`)) {
        seen.add(`yt:${ytId}`);
        results.push({ raw: line, youtubeId: ytId });
      }
      continue;
    }

    if (isDirectMp4Url(line)) {
      if (!seen.has(`mp4:${line}`)) {
        seen.add(`mp4:${line}`);
        results.push({ raw: line, mp4Url: line });
      }
    }
  }

  return results;
}

export const CreatorStudioView: React.FC = () => {
  const {
    state,
    creatorMetrics,
    publishCreatorVideo,
    publishBulkCreatorVideos,
    deleteCreatorVideo,
    openVideoInFeed,
    pushToast,
  } = useComflu();

  // 10-Second Bulk Paste Importer state
  const [bulkLinksText, setBulkLinksText] = useState('');
  const [bulkCategoryMode, setBulkCategoryMode] = useState<'Auto' | ReelCategory>('Auto');
  const [isImportingBulk, setIsImportingBulk] = useState(false);

  // Single Video Publisher state (YouTube Shorts URL or direct .mp4 URL)
  const [videoLinkInput, setVideoLinkInput] = useState('');
  const [title, setTitle] = useState('');
  const [channelName, setChannelName] = useState('');
  const [category, setCategory] = useState<ReelCategory>('Tech');
  const [productName, setProductName] = useState('');
  const [matchType, setMatchType] = useState<'Exact Match' | 'Similar Match'>('Exact Match');
  const [store, setStore] = useState<StoreName>('Amazon');
  const [price, setPrice] = useState('149');
  const [storeUrl, setStoreUrl] = useState('');
  const [isAffiliateSponsored, setIsAffiliateSponsored] = useState(false);

  const [isDragging, setIsDragging] = useState(false);

  const parsedBulkItems = useMemo(() => parseBulkLines(bulkLinksText), [bulkLinksText]);
  const ytCount = parsedBulkItems.filter((p) => Boolean(p.youtubeId)).length;
  const mp4Count = parsedBulkItems.filter((p) => Boolean(p.mp4Url)).length;

  const detectedSingleYtId = extractYouTubeVideoId(videoLinkInput);
  const detectedSingleMp4 = !detectedSingleYtId && isDirectMp4Url(videoLinkInput) ? videoLinkInput.trim() : null;

  const handleBulkImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isImportingBulk) return;

    if (parsedBulkItems.length === 0) {
      pushToast(
        'Geçerli Link Yapıştırın',
        'Her satıra bir YouTube Shorts (youtube.com/shorts/...) veya direkt .mp4 linki ekleyin.',
        'default'
      );
      return;
    }

    setIsImportingBulk(true);
    try {
      const inputs: PublishCreatorVideoInput[] = await Promise.all(
        parsedBulkItems.map(async (item, idx) => {
          if (item.youtubeId) {
            const meta = await fetchYouTubeOEmbedMeta(item.youtubeId, 1600);
            const rawTitle = meta?.title || `Featured Short #${idx + 1}`;
            const cleanTitle = cleanProductTitle(rawTitle) || `Featured Short #${idx + 1}`;
            const inferredCat =
              bulkCategoryMode === 'Auto' ? inferCategoryFromFilename(cleanTitle) : bulkCategoryMode;
            const inferredPrice = getDefaultPriceForCategory(inferredCat, idx);
            const primaryStore: StoreName =
              inferredCat === 'Beauty'
                ? 'Sephora'
                : inferredCat === 'Fashion'
                ? 'Nike'
                : 'Amazon';

            return {
              youtubeId: item.youtubeId,
              posterUrl: meta?.thumbnailUrl || getYouTubeThumbnailUrl(item.youtubeId),
              title: cleanTitle,
              channelName: meta?.authorName || 'Creator Spotlight',
              category: inferredCat,
              productName: cleanTitle,
              matchType: 'Exact Match',
              store: primaryStore,
              price: inferredPrice,
              storeUrl: buildStoreSearchUrl(primaryStore, cleanTitle),
              isAffiliateSponsored: false,
            };
          }

          const url = item.mp4Url!;
          const parsedMeta = parseFilenameToProductMeta(url);
          const resolvedCat =
            bulkCategoryMode === 'Auto' ? parsedMeta.category : bulkCategoryMode;
          const inferredPrice = getDefaultPriceForCategory(resolvedCat, idx);

          return {
            videoUrl: url,
            posterUrl: getDefaultPosterForCategory(resolvedCat),
            title: parsedMeta.productName,
            channelName: 'Creator Studio',
            category: resolvedCat,
            productName: parsedMeta.productName,
            matchType: 'Exact Match',
            store: 'Amazon',
            price: inferredPrice,
            storeUrl: buildStoreSearchUrl('Amazon', parsedMeta.productName),
            isAffiliateSponsored: false,
          };
        })
      );

      publishBulkCreatorVideos(inputs);
      setBulkLinksText('');
    } finally {
      setIsImportingBulk(false);
    }
  };

  const handleBulkFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const mp4Files = Array.from(fileList).filter(
      (file) =>
        file.type === 'video/mp4' ||
        file.name.toLowerCase().endsWith('.mp4') ||
        file.type.startsWith('video/')
    );

    if (mp4Files.length === 0) {
      pushToast('Sadece MP4 Dosyaları', 'Lütfen bir veya birden fazla .mp4 video dosyası seçin.', 'default');
      return;
    }

    const inputs: PublishCreatorVideoInput[] = mp4Files.map((file, idx) => {
      const objectUrl = URL.createObjectURL(file);
      const parsed = parseFilenameToProductMeta(file.name);
      const inferredPrice = getDefaultPriceForCategory(parsed.category, idx);
      const cleanProduct = parsed.productName;

      return {
        videoUrl: objectUrl,
        posterUrl: getDefaultPosterForCategory(parsed.category),
        title: cleanProduct,
        channelName: 'Creator Studio',
        category: parsed.category,
        productName: cleanProduct,
        matchType: 'Exact Match',
        store: 'Amazon',
        price: inferredPrice,
        storeUrl: buildStoreSearchUrl('Amazon', cleanProduct),
        isAffiliateSponsored: false,
      };
    });

    publishBulkCreatorVideos(inputs);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleBulkFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleBulkFiles(e.dataTransfer.files);
  };

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = videoLinkInput.trim();
    const ytId = extractYouTubeVideoId(trimmed);
    const mp4 = !ytId && isDirectMp4Url(trimmed) ? trimmed : null;

    if (!ytId && !mp4) {
      pushToast(
        'Geçerli Video Linki Gerekli',
        'Bir YouTube Shorts linki (youtube.com/shorts/...) veya direkt .mp4 URL girin.',
        'default'
      );
      return;
    }

    const fallbackName = ytId ? 'Öne Çıkan Ürün' : parseFilenameToProductMeta(trimmed).productName;
    const cleanProduct = productName.trim() || fallbackName;
    const cleanTitle = title.trim() || cleanProduct;
    const cleanChannel = channelName.trim() || 'Comflu İçerik Üreticisi';
    const numericPrice = enforceRealisticUSDPrice(cleanProduct, Math.max(1, Number(price) || 99), category);
    const resolvedUrl = storeUrl.trim().startsWith('http')
      ? storeUrl.trim()
      : buildStoreSearchUrl(store, cleanProduct);

    publishCreatorVideo({
      youtubeId: ytId || undefined,
      videoUrl: mp4 || undefined,
      posterUrl: ytId ? getYouTubeThumbnailUrl(ytId) : getDefaultPosterForCategory(category),
      title: cleanTitle,
      channelName: cleanChannel,
      category,
      productName: cleanProduct,
      matchType,
      store,
      price: numericPrice,
      storeUrl: resolvedUrl,
      isAffiliateSponsored,
    });

    setVideoLinkInput('');
    setTitle('');
    setChannelName('');
    setProductName('');
    setPrice('149');
    setStoreUrl('');
    setIsAffiliateSponsored(false);
  };

  return (
    <div className="h-[100dvh] min-h-[100dvh] w-full overflow-y-auto overscroll-contain bg-[#F5F5F7] px-4 pb-28 pt-20 text-[#0B0B0F] transition-colors duration-250 sm:px-6 md:pt-8 dark:bg-[#070709] dark:text-white">
      <div className="mx-auto max-w-4xl space-y-5 pb-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-bold tracking-[-0.03em] text-[#0B0B0F] dark:text-white">
              İçerik Stüdyosu
            </h1>
            <p className="mt-0.5 text-xs text-[#52525B] dark:text-[#9CA3AF]">
              5–30 YouTube Shorts veya MP4 linkini yapıştırarak canlı Reels akışını 10 saniyede
              zenginleştir.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBulkLinksText(SAMPLE_BULK_LINKS)}
            className="ease-comflu inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#2563EB]/30 bg-[#2563EB]/10 px-3.5 text-xs font-semibold text-[#2563EB] transition-all hover:border-[#2563EB]/60 hover:bg-[#2563EB]/15 active:scale-[0.96] dark:border-[#3B82F6]/35 dark:bg-[#2563EB]/15 dark:text-[#60A5FA] dark:hover:bg-[#2563EB]/25"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>5 Örnek Short Yükle</span>
          </button>
        </div>

        {/* Creator Metrics Bar */}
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
              <MousePointerClick className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-[#0B0B0F] dark:text-white">
              {formatCompactCount(creatorMetrics.storeClicks)}
            </p>
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-white p-3.5 dark:border-white/[0.09] dark:bg-[#111216]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
              <span>Tahmini Gelir</span>
              <DollarSign className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              ${creatorMetrics.estimatedRevenue.toFixed(2)}
            </p>
          </div>
        </section>

        {/* 10-Second Bulk Video Link Importer */}
        <section className="rounded-3xl border border-[#2563EB]/25 bg-white p-5 sm:p-6 dark:border-[#3B82F6]/25 dark:bg-[#111216]">
          <div className="mb-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B0B0F] dark:text-white">
                Toplu Reels Ekle (Link Yapıştır)
              </h2>
              <p className="text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                Her satıra bir YouTube Shorts (<span className="font-mono text-[#0B0B0F]/75 dark:text-white/75">youtube.com/shorts/...</span>) veya direkt <span className="font-mono text-[#0B0B0F]/75 dark:text-white/75">.mp4</span> linki yapıştırın.
              </p>
            </div>
            {parsedBulkItems.length > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {ytCount > 0 ? `${ytCount} Shorts` : ''}
                  {ytCount > 0 && mp4Count > 0 ? ' · ' : ''}
                  {mp4Count > 0 ? `${mp4Count} MP4` : ''} hazır
                </span>
              </span>
            )}
          </div>

          <form onSubmit={handleBulkImportSubmit} className="space-y-3.5">
            <textarea
              rows={5}
              value={bulkLinksText}
              onChange={(e) => setBulkLinksText(e.target.value)}
              placeholder={
                'https://www.youtube.com/shorts/RwjB3t24Wpo\nhttps://www.youtube.com/shorts/xVQfeNAV_QA\nhttps://www.youtube.com/shorts/UWxv1LDw2AI\nhttps://cdn.example.com/product-demo.mp4'
              }
              className="w-full rounded-2xl border border-black/[0.1] bg-[#F5F5F7] p-3.5 font-mono text-xs leading-relaxed text-[#0B0B0F] placeholder:text-[#52525B]/55 outline-none transition-colors focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:placeholder:text-white/30 dark:focus:border-[#3B82F6]"
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
                  Kategori:
                </span>
                {BULK_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBulkCategoryMode(cat)}
                    className={`ease-comflu rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all active:scale-[0.96] ${
                      bulkCategoryMode === cat
                        ? 'bg-[#0B0B0F] text-white dark:bg-white dark:text-[#070709]'
                        : 'border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] hover:bg-black/[0.06] hover:text-[#0B0B0F] dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#9CA3AF] dark:hover:bg-white/[0.1] dark:hover:text-white'
                    }`}
                  >
                    {cat === 'Auto' ? 'Otomatik' : cat}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isImportingBulk || parsedBulkItems.length === 0}
                className="btn-sheen ease-comflu inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.3)] transition-all hover:bg-[#3B82F6] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isImportingBulk ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>İçe Aktarılıyor...</span>
                  </>
                ) : (
                  <span>
                    {parsedBulkItems.length > 0 ? `${parsedBulkItems.length} ` : ''}Reels&apos;i
                    Akışa Ekle
                  </span>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Multi-File Bulk MP4 Upload Dropzone */}
        <section className="rounded-3xl border border-black/[0.08] bg-white p-5 sm:p-6 dark:border-white/[0.09] dark:bg-[#111216]">
          <div className="mb-3">
            <h2 className="font-display text-sm font-bold text-[#0B0B0F] dark:text-white">
              Yerel MP4 Dosyalarını Sürükle &amp; Bırak
            </h2>
            <p className="text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
              Cihazından bir veya birden fazla `.mp4` videosunu seçerek canlı akışta hemen oynat.
            </p>
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-all ${
              isDragging
                ? 'border-[#2563EB] bg-[#2563EB]/10 dark:border-[#3B82F6] dark:bg-[#2563EB]/15'
                : 'border-black/[0.12] bg-[#F5F5F7] hover:border-[#2563EB]/60 hover:bg-[#2563EB]/[0.05] dark:border-white/[0.14] dark:bg-[#0B0C0F] dark:hover:border-[#3B82F6]/60 dark:hover:bg-[#2563EB]/[0.07]'
            }`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2563EB]/12 text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]">
              <Upload className="h-4 w-4" />
            </span>
            <p className="text-xs font-bold text-[#0B0B0F] dark:text-white">
              `.mp4` video dosyalarını seç veya sürükleyip bırak
            </p>
            <input
              type="file"
              accept="video/mp4"
              multiple
              onChange={handleFileInputChange}
              className="hidden"
            />
          </label>
        </section>

        {/* Single Video Publisher with Custom Product Metadata */}
        <section className="rounded-3xl border border-black/[0.08] bg-white p-5 sm:p-6 dark:border-white/[0.09] dark:bg-[#111216]">
          <div className="mb-4 border-b border-black/[0.08] pb-3.5 dark:border-white/[0.08]">
            <h2 className="font-display text-sm font-bold text-[#0B0B0F] dark:text-white">
              Tekli Reel &amp; Ürün Etiketi Yayınla
            </h2>
            <p className="text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
              Özel ürün fiyatı (USD) ve mağaza linkiyle tek bir YouTube Short veya MP4 video ekle.
            </p>
          </div>

          <form onSubmit={handleSubmitSingle} className="grid gap-5 lg:grid-cols-12">
            {/* Left / Live Masked Preview */}
            <div className="space-y-3 lg:col-span-5">
              <label className="block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                YouTube Shorts veya MP4 Linki
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B]/60 dark:text-white/40" />
                <input
                  type="text"
                  value={videoLinkInput}
                  onChange={(e) => setVideoLinkInput(e.target.value)}
                  placeholder="https://youtube.com/shorts/... veya .mp4 linki"
                  className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] pl-10 pr-3 text-xs text-[#0B0B0F] placeholder:text-[#52525B]/55 outline-none transition-colors focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:placeholder:text-white/30 dark:focus:border-[#3B82F6]"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-black/[0.09] bg-black dark:border-white/[0.1] dark:bg-[#070709]">
                {detectedSingleYtId ? (
                  <div className="relative aspect-[9/16] max-h-64 w-full overflow-hidden">
                    <iframe
                      src={buildMaskedYouTubeEmbedUrl(detectedSingleYtId)}
                      title="YouTube Short preview"
                      allow="autoplay; encrypted-media"
                      className="pointer-events-none h-full w-full scale-[1.22] border-0"
                    />
                  </div>
                ) : detectedSingleMp4 ? (
                  <video
                    src={detectedSingleMp4}
                    controls
                    muted
                    playsInline
                    disablePictureInPicture
                    loop
                    preload="metadata"
                    crossOrigin="anonymous"
                    {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
                    className="aspect-video w-full bg-black object-cover"
                  />
                ) : (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-[#F5F5F7] p-4 text-center dark:bg-[#0B0C0F]">
                    <Film className="h-6 w-6 text-[#52525B]/45 dark:text-white/25" />
                    <p className="text-xs font-medium text-[#52525B] dark:text-[#9CA3AF]">
                      Geçerli bir YouTube Shorts veya MP4 linki girdiğinde önizleme otomatik açılır.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right / Metadata & Product Tagging */}
            <div className="space-y-3.5 lg:col-span-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                    Video Başlığı
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Örn. iPhone 16 Ultramarine İnceleme"
                    className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs text-[#0B0B0F] placeholder:text-[#52525B]/55 outline-none focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:placeholder:text-white/30 dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                    Kanal Adı
                  </label>
                  <input
                    type="text"
                    required
                    value={channelName}
                    onChange={(e) => setChannelName(e.target.value)}
                    placeholder="Örn. Tech Spotlight"
                    className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs text-[#0B0B0F] placeholder:text-[#52525B]/55 outline-none focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:placeholder:text-white/30 dark:focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                  Kategori
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`ease-comflu h-9 rounded-xl text-xs font-semibold transition-all active:scale-[0.96] ${
                        category === cat
                          ? 'bg-[#0B0B0F] text-white dark:bg-white dark:text-[#070709]'
                          : 'border border-black/[0.08] bg-[#F5F5F7] text-[#52525B] hover:bg-black/[0.06] hover:text-[#0B0B0F] dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-[#9CA3AF] dark:hover:bg-white/[0.1] dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                    Etiketlenen Ürün Adı
                  </label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Örn. Sony WH-1000XM5"
                    className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs text-[#0B0B0F] placeholder:text-[#52525B]/55 outline-none focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:placeholder:text-white/30 dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                    Eşleşme Tipi
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-1 dark:border-white/[0.08] dark:bg-[#0B0C0F]">
                    {(['Exact Match', 'Similar Match'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setMatchType(type)}
                        className={`ease-comflu h-9 rounded-lg text-[11px] font-semibold transition-all ${
                          matchType === type
                            ? 'bg-white text-[#0B0B0F] shadow-xs dark:bg-white dark:text-[#070709]'
                            : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                        }`}
                      >
                        {formatMatchTypeTR(type)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                    Birincil Mağaza
                  </label>
                  <select
                    value={store}
                    onChange={(e) => setStore(e.target.value as StoreName)}
                    className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs text-[#0B0B0F] outline-none focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:focus:border-[#3B82F6]"
                  >
                    {STORE_OPTIONS.map((s) => (
                      <option
                        key={s}
                        value={s}
                        className="bg-white text-[#0B0B0F] dark:bg-[#111216] dark:text-white"
                      >
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                    Fiyat (USD)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="149"
                    className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 font-mono text-xs tabular-nums text-[#0B0B0F] outline-none focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                    Mağaza / Link URL
                  </label>
                  <input
                    type="url"
                    value={storeUrl}
                    onChange={(e) => setStoreUrl(e.target.value)}
                    placeholder="https://... (boş bırakılırsa otomatik)"
                    className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs text-[#0B0B0F] placeholder:text-[#52525B]/55 outline-none focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-[#0B0C0F] dark:text-white dark:placeholder:text-white/30 dark:focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2.5 dark:border-white/[0.08] dark:bg-[#0B0C0F]">
                <div>
                  <p className="text-xs font-semibold text-[#0B0B0F] dark:text-white">
                    İş Ortağı / Sponsorlu
                  </p>
                  <p className="text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                    Video kartı ve mağaza teklifinde şeffaf bilgilendirme rozeti gösterir.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isAffiliateSponsored}
                  onClick={() => setIsAffiliateSponsored((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    isAffiliateSponsored
                      ? 'bg-[#2563EB]'
                      : 'bg-black/15 dark:bg-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      isAffiliateSponsored ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <button
                type="submit"
                className="btn-sheen ease-comflu h-12 w-full rounded-2xl bg-[#0B0B0F] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#2563EB] active:scale-[0.98] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
              >
                Akışta Yayınla
              </button>
            </div>
          </form>
        </section>

        {/* Published Videos Manager */}
        <section className="rounded-3xl border border-black/[0.08] bg-white p-5 sm:p-6 dark:border-white/[0.09] dark:bg-[#111216]">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B0B0F] dark:text-white">
                Yayınlanan Videolar
              </h2>
              <p className="text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                Canlı Reels akışının başına eklenen YouTube Shorts &amp; MP4 klipler.
              </p>
            </div>
            <span className="rounded-lg border border-black/[0.08] bg-[#F5F5F7] px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-[#0B0B0F]/80 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/80">
              {state.creatorVideos.length} video
            </span>
          </div>

          {state.creatorVideos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/[0.12] bg-[#F5F5F7] px-4 py-8 text-center dark:border-white/[0.12] dark:bg-[#0B0C0F]">
              <p className="text-xs font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                Henüz özel Creator Reel eklenmedi
              </p>
              <p className="mt-1 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                Yukarıdaki Toplu Reels Ekle alanını kullan veya &ldquo;5 Örnek Short Yükle&rdquo;
                butonuna tıkla.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.creatorVideos.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-3 sm:flex-row sm:items-center dark:border-white/[0.08] dark:bg-[#16181E]"
                >
                  {item.youtubeId ? (
                    <div className="flex h-20 w-full shrink-0 items-center justify-center rounded-xl border border-black/[0.1] bg-[#0B0C0F] text-white sm:h-16 sm:w-28 dark:border-white/[0.1] dark:bg-[#070709]">
                      <div className="flex flex-col items-center gap-1">
                        <Youtube className="h-5 w-5 text-red-500" />
                        <span className="font-mono text-[10px] text-white/75">
                          {item.youtubeId}
                        </span>
                      </div>
                    </div>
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
                      className="h-24 w-full shrink-0 rounded-xl border border-black/[0.1] bg-black object-cover sm:h-16 sm:w-28 dark:border-white/[0.1]"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                      <span className="font-bold text-[#0B0B0F] dark:text-white">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                        {item.productName} ({formatUSD(item.price)})
                      </span>
                      {item.isAffiliateSponsored && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>İş Ortağı</span>
                        </>
                      )}
                    </div>

                    <p className="mt-1 truncate text-xs font-bold text-[#0B0B0F] dark:text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52525B] dark:text-[#9CA3AF]">
                      {item.channelName} · {item.store} · {formatMatchTypeTR(item.matchType)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openVideoInFeed(item.id)}
                      className="ease-comflu inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B0B0F] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
                    >
                      <span>Akışta Aç</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCreatorVideo(item.id)}
                      aria-label={`Sil: ${item.title}`}
                      className="ease-comflu inline-flex h-9 items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-500/20 active:scale-[0.96] dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Sil</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
