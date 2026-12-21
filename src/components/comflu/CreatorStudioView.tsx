import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Eye,
  Link2,
  MousePointerClick,
  Play,
  ScanSearch,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { ReelCategory, StoreName } from '../../types/commerce';
import { buildStoreSearchUrl, formatCompactCount, formatUSD } from '../../utils/pricing';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  extractYouTubeVideoId,
} from '../../utils/youtube';

const CATEGORIES: ReelCategory[] = ['Tech', 'Gadgets', 'Beauty', 'Fashion'];

const STORE_OPTIONS: StoreName[] = [
  'Amazon',
  'Best Buy',
  'Apple Store',
  'Google Store',
  'DJI Store',
  'Target',
  'Walmart',
  'Sephora',
  'Nike',
  'eBay',
  'Official Store',
];

const SAMPLE_VIDEOS = [
  {
    youtubeUrl: 'https://www.youtube.com/watch?v=XUaGCHBcqj0',
    title: 'The Best TINY Tech on the Internet!',
    channelName: 'Mrwhosetheboss',
    category: 'Tech' as ReelCategory,
    productName: 'ShiftCam Planck Mini SSD',
    matchType: 'Exact Match' as const,
    store: 'Amazon' as StoreName,
    price: '125',
    storeUrl: 'https://www.amazon.com/s?k=ShiftCam+Planck+Mini+SSD',
    isAffiliateSponsored: true,
  },
  {
    youtubeUrl: 'https://www.youtube.com/shorts/0L-MBwlNVFI',
    title: 'Tiny Gadget is Always Listening...',
    channelName: 'Unbox Therapy',
    category: 'Gadgets' as ReelCategory,
    productName: 'PLAUD Note AI Voice Recorder',
    matchType: 'Exact Match' as const,
    store: 'Amazon' as StoreName,
    price: '159',
    storeUrl: 'https://www.amazon.com/s?k=PLAUD+Note+AI+Voice+Recorder',
    isAffiliateSponsored: false,
  },
];

export const CreatorStudioView: React.FC = () => {
  const {
    state,
    creatorMetrics,
    publishCreatorVideo,
    deleteCreatorVideo,
    openVideoInFeed,
    pushToast,
  } = useComflu();

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [title, setTitle] = useState('');
  const [channelName, setChannelName] = useState('');
  const [category, setCategory] = useState<ReelCategory>('Tech');
  const [productName, setProductName] = useState('');
  const [matchType, setMatchType] = useState<'Exact Match' | 'Similar Match'>('Exact Match');
  const [store, setStore] = useState<StoreName>('Amazon');
  const [price, setPrice] = useState('99');
  const [storeUrl, setStoreUrl] = useState('');
  const [isAffiliateSponsored, setIsAffiliateSponsored] = useState(false);

  const [isFetchingMeta, setIsFetchingMeta] = useState(false);
  const [metaDetected, setMetaDetected] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [sampleIndex, setSampleIndex] = useState(0);

  const parsedVideoId = extractYouTubeVideoId(youtubeUrl);

  // Auto-fetch real YouTube title & channel name via noembed when a valid ID is entered
  useEffect(() => {
    setPreviewPlaying(false);
    setMetaDetected(false);

    if (!parsedVideoId) return;

    let cancelled = false;
    setIsFetchingMeta(true);

    fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${parsedVideoId}`
      )}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.title === 'string' && data.title.trim()) {
          setTitle(data.title.trim());
          setMetaDetected(true);
        }
        if (typeof data.author_name === 'string' && data.author_name.trim()) {
          setChannelName(data.author_name.trim());
          setMetaDetected(true);
        }
      })
      .catch(() => {
        // Silent fallback to manual fields
      })
      .finally(() => {
        if (!cancelled) setIsFetchingMeta(false);
      });

    return () => {
      cancelled = true;
    };
  }, [parsedVideoId]);

  const handleAutoFillSample = () => {
    const sample = SAMPLE_VIDEOS[sampleIndex % SAMPLE_VIDEOS.length];
    setSampleIndex((i) => i + 1);
    setYoutubeUrl(sample.youtubeUrl);
    setTitle(sample.title);
    setChannelName(sample.channelName);
    setCategory(sample.category);
    setProductName(sample.productName);
    setMatchType(sample.matchType);
    setStore(sample.store);
    setPrice(sample.price);
    setStoreUrl(sample.storeUrl);
    setIsAffiliateSponsored(sample.isAffiliateSponsored);
    setPreviewPlaying(false);
    pushToast('Sample Loaded', 'Review fields below and click Publish to Feed.', 'brand');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedVideoId) {
      pushToast('Valid YouTube Link Required', 'Paste a YouTube or Shorts URL first.', 'default');
      return;
    }

    const cleanProduct = productName.trim() || 'Featured Product';
    const cleanTitle = title.trim() || cleanProduct;
    const cleanChannel = channelName.trim() || 'Comflu Creator';
    const numericPrice = Math.max(1, Number(price) || 49);
    const resolvedUrl = storeUrl.trim().startsWith('http')
      ? storeUrl.trim()
      : buildStoreSearchUrl(store, cleanProduct);

    publishCreatorVideo({
      youtubeVideoId: parsedVideoId,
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

    setYoutubeUrl('');
    setTitle('');
    setChannelName('');
    setProductName('');
    setPrice('99');
    setStoreUrl('');
    setIsAffiliateSponsored(false);
    setPreviewPlaying(false);
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F8FAFC] px-4 py-5 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-5 pb-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-950">
              Creator Studio
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Paste any YouTube or Shorts URL to auto-fetch metadata, attach a product match, and
              publish directly to the live Feed.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAutoFillSample}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-blue-700 shadow-xs transition-all hover:border-blue-300 hover:bg-blue-50 active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Auto-Fill Sample Video</span>
          </button>
        </div>

        {/* Section (a): Creator Metrics Bar */}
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

        {/* Section (b): Smart Video Publisher Form (Auto-Metadata) */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.05)] sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-950">
                Smart Video Publisher
              </h2>
              <p className="text-[11px] text-slate-500">
                Supports youtube.com/watch?v=, youtu.be/, and youtube.com/shorts/
              </p>
            </div>
            {metaDetected && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Metadata Synced</span>
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-12">
            {/* Left / Live Preview */}
            <div className="space-y-3 lg:col-span-5">
              <label className="block text-xs font-semibold text-slate-700">
                YouTube or Shorts URL
              </label>
              <div className="relative">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="https://youtube.com/shorts/..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
                />
              </div>

              {isFetchingMeta && (
                <p className="text-[11px] font-medium text-blue-600">
                  Fetching YouTube video title &amp; channel...
                </p>
              )}

              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50">
                {parsedVideoId ? (
                  <div className="relative aspect-video w-full bg-slate-950">
                    {previewPlaying ? (
                      <iframe
                        src={buildYouTubeEmbedUrl(parsedVideoId, { autoplay: true })}
                        title={title || 'YouTube preview'}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    ) : (
                      <>
                        <img
                          src={buildYouTubeThumbnailUrl(parsedVideoId)}
                          alt={title || 'YouTube thumbnail preview'}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPreviewPlaying(true)}
                          className="absolute inset-0 flex items-center justify-center bg-slate-950/25 transition-colors hover:bg-slate-950/35"
                        >
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-lg">
                            <Play className="h-5 w-5 translate-x-0.5 fill-current" />
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-4 text-center">
                    <Video className="h-6 w-6 text-slate-300" />
                    <p className="text-xs font-medium text-slate-500">
                      Live video preview appears automatically when you paste a valid YouTube link.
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
                    placeholder="Auto-filled or custom title"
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
                    placeholder="e.g., Unbox Therapy"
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
                    Store Name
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
                    placeholder="99"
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

              {/* Affiliate / Sponsored Disclosure Toggle */}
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

        {/* Section (c): Published Videos Manager */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-950">
                Published Videos Manager
              </h2>
              <p className="text-[11px] text-slate-500">
                Creator-published videos persisted locally and synced to the live Feed.
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-slate-700">
              {state.creatorVideos.length} published
            </span>
          </div>

          {state.creatorVideos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 py-8 text-center">
              <p className="text-xs font-semibold text-slate-700">
                No creator videos published yet
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Use &ldquo;Auto-Fill Sample Video&rdquo; or paste any YouTube URL above to publish
                your first shoppable video.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.creatorVideos.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-3 sm:flex-row sm:items-center"
                >
                  <img
                    src={buildYouTubeThumbnailUrl(item.youtubeVideoId)}
                    alt={item.title}
                    className="h-20 w-full shrink-0 rounded-xl border border-slate-200 object-cover sm:h-16 sm:w-28"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-950 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {item.category}
                      </span>
                      <span className="rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                        {item.productName} · {formatUSD(item.price)}
                      </span>
                      {item.isAffiliateSponsored && (
                        <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          Affiliate / Sponsored
                        </span>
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
