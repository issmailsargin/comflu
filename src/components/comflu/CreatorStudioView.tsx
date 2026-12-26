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
import { buildStoreSearchUrl, formatCompactCount, formatUSD } from '../../utils/pricing';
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
        'Paste Valid Links',
        'Paste YouTube Shorts URLs (youtube.com/shorts/...) or direct .mp4 URLs, one per line.',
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
      pushToast('MP4 Files Only', 'Select or drop one or more .mp4 video files.', 'default');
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
        'Valid Video Link Required',
        'Enter a YouTube Shorts URL (youtube.com/shorts/...) or direct .mp4 URL.',
        'default'
      );
      return;
    }

    const fallbackName = ytId ? 'Featured Short Product' : parseFilenameToProductMeta(trimmed).productName;
    const cleanProduct = productName.trim() || fallbackName;
    const cleanTitle = title.trim() || cleanProduct;
    const cleanChannel = channelName.trim() || 'Comflu Creator';
    const numericPrice = Math.max(1, Number(price) || 49);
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
    <div className="h-[100dvh] min-h-[100dvh] w-full overflow-y-auto bg-[#F8FAFC] px-4 pb-28 pt-16 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-5 pb-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-950">
              Creator Studio
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Paste 5–30 YouTube Shorts or MP4 URLs to populate the infinite live Reels feed in 10
              seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBulkLinksText(SAMPLE_BULK_LINKS)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-blue-700 shadow-xs transition-all hover:border-blue-300 hover:bg-blue-50 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Load 5 Sample Shorts</span>
          </button>
        </div>

        {/* Creator Metrics Bar */}
        <section
          aria-label="Creator Metrics"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Total Views</span>
              <Eye className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-950">
              {formatCompactCount(creatorMetrics.totalViews)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Product Scans</span>
              <ScanSearch className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-950">
              {formatCompactCount(creatorMetrics.productScans)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Store Clicks</span>
              <MousePointerClick className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-950">
              {formatCompactCount(creatorMetrics.storeClicks)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Est. Affiliate Revenue</span>
              <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
            </div>
            <p className="mt-1.5 font-mono text-lg font-bold tabular-nums text-emerald-700">
              ${creatorMetrics.estimatedRevenue.toFixed(2)}
            </p>
          </div>
        </section>

        {/* 10-Second Bulk Video Link Importer */}
        <section className="rounded-3xl border border-blue-200/80 bg-white p-5 shadow-[0_14px_38px_rgba(37,99,235,0.06)] sm:p-6">
          <div className="mb-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-950">
                Bulk Add Reels (Paste Links)
              </h2>
              <p className="text-[11px] text-slate-500">
                Paste 5–30 YouTube Shorts URLs (<span className="font-mono">youtube.com/shorts/...</span>) or direct <span className="font-mono">.mp4</span> links, one per line. Saved automatically across refreshes.
              </p>
            </div>
            {parsedBulkItems.length > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {ytCount > 0 ? `${ytCount} Shorts` : ''}
                  {ytCount > 0 && mp4Count > 0 ? ' · ' : ''}
                  {mp4Count > 0 ? `${mp4Count} MP4` : ''} ready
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
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-slate-500">Category:</span>
                {BULK_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBulkCategoryMode(cat)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      bulkCategoryMode === cat
                        ? 'bg-slate-950 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat === 'Auto' ? 'Auto-Detect' : cat}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isImportingBulk || parsedBulkItems.length === 0}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isImportingBulk ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Importing Reels...</span>
                  </>
                ) : (
                  <span>
                    Import {parsedBulkItems.length > 0 ? `${parsedBulkItems.length} ` : ''}Reels to
                    Live Feed
                  </span>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Multi-File Bulk MP4 Upload Dropzone */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-6">
          <div className="mb-3">
            <h2 className="font-display text-sm font-bold text-slate-950">
              Drag &amp; Drop Local MP4 Files
            </h2>
            <p className="text-[11px] text-slate-500">
              Upload one or more `.mp4` files from your device for instant playback in the live feed.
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
                ? 'border-blue-500 bg-blue-50/70'
                : 'border-slate-300 bg-[#F8FAFC] hover:border-blue-400 hover:bg-blue-50/30'
            }`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-xs">
              <Upload className="h-4 w-4" />
            </span>
            <p className="text-xs font-bold text-slate-900">
              Select or drag &amp; drop `.mp4` video files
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
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-6">
          <div className="mb-4 border-b border-slate-100 pb-3.5">
            <h2 className="font-display text-sm font-bold text-slate-950">
              Single Reel &amp; Custom Product Tag Publisher
            </h2>
            <p className="text-[11px] text-slate-500">
              Publish an individual YouTube Short or MP4 clip with exact product pricing.
            </p>
          </div>

          <form onSubmit={handleSubmitSingle} className="grid gap-5 lg:grid-cols-12">
            {/* Left / Live Masked Preview */}
            <div className="space-y-3 lg:col-span-5">
              <label className="block text-xs font-semibold text-slate-700">
                YouTube Shorts or MP4 URL
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={videoLinkInput}
                  onChange={(e) => setVideoLinkInput(e.target.value)}
                  placeholder="https://youtube.com/shorts/... or .mp4 URL"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950">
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
                    className="aspect-video w-full bg-slate-950 object-cover"
                  />
                ) : (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 bg-slate-50 p-4 text-center">
                    <Film className="h-6 w-6 text-slate-300" />
                    <p className="text-xs font-medium text-slate-500">
                      Video preview appears automatically for valid YouTube Shorts or MP4 URLs.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right / Metadata & Product Tagging */}
            <div className="space-y-3.5 lg:col-span-7">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Video Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., iPhone 16 Ultramarine Review"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Channel Name
                  </label>
                  <input
                    type="text"
                    required
                    value={channelName}
                    onChange={(e) => setChannelName(e.target.value)}
                    placeholder="e.g., Tech Spotlight"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`h-9 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
                        category === cat
                          ? 'bg-slate-950 text-white shadow-xs'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tagged Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g., Sony WH-1000XM5"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Match Type
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                    {(['Exact Match', 'Similar Match'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setMatchType(type)}
                        className={`h-9 rounded-lg text-[11px] font-semibold transition-all ${
                          matchType === type
                            ? 'bg-white text-slate-950 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Primary Store
                  </label>
                  <select
                    value={store}
                    onChange={(e) => setStore(e.target.value as StoreName)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
                  >
                    {STORE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="149"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Store / Affiliate URL
                  </label>
                  <input
                    type="url"
                    value={storeUrl}
                    onChange={(e) => setStoreUrl(e.target.value)}
                    placeholder="https://... (auto if blank)"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-[#F8FAFC] px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-slate-900">Affiliate / Sponsored</p>
                  <p className="text-[11px] text-slate-500">
                    Displays a clear disclosure badge on the video card and store offer.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isAffiliateSponsored}
                  onClick={() => setIsAffiliateSponsored((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    isAffiliateSponsored ? 'bg-blue-600' : 'bg-slate-300'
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
                className="h-12 w-full rounded-2xl bg-slate-950 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-600 active:scale-[0.99]"
              >
                Publish to Feed
              </button>
            </div>
          </form>
        </section>

        {/* Published Videos Manager */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-950">
                Published Videos Manager
              </h2>
              <p className="text-[11px] text-slate-500">
                Creator-added YouTube Shorts &amp; MP4 Reels currently prepended to the infinite Feed.
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-slate-700">
              {state.creatorVideos.length} published
            </span>
          </div>

          {state.creatorVideos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 py-8 text-center">
              <p className="text-xs font-semibold text-slate-700">
                No custom creator Reels added yet
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Use Bulk Add Reels above or click &ldquo;Load 5 Sample Shorts&rdquo; to import
                instantly.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.creatorVideos.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 sm:flex-row sm:items-center"
                >
                  {item.youtubeId ? (
                    <div className="flex h-20 w-full shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-950 text-white sm:h-16 sm:w-28">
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
                      className="h-24 w-full shrink-0 rounded-xl border border-slate-200 bg-slate-950 object-cover sm:h-16 sm:w-28"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-bold text-slate-900">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-700">
                        {item.productName} ({formatUSD(item.price)})
                      </span>
                      {item.isAffiliateSponsored && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Affiliate</span>
                        </>
                      )}
                    </div>

                    <p className="mt-1 truncate text-xs font-bold text-slate-950">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {item.channelName} · {item.store} · {item.matchType}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openVideoInFeed(item.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-950 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-blue-600"
                    >
                      <span>Open in Feed</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCreatorVideo(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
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
