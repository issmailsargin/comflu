import React, { useState } from 'react';
import { Upload, Link2, ScanSearch, Check } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { MEDIA_ASSETS } from '../../data/mediaAssets';
import { ReelCategory, TaggedProduct, VideoPost } from '../../types/commerce';
import {
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
} from '../../utils/pricing';
import { scanProductFromImage } from '../../utils/visualScanner';

const COVERS: Array<{ label: string; category: ReelCategory; url: string }> = [
  { label: 'Kozmetik', category: 'Kozmetik', url: MEDIA_ASSETS.cosmeticsLight },
  { label: 'Moda', category: 'Moda', url: MEDIA_ASSETS.fashionLight },
  { label: 'Teknoloji', category: 'Teknoloji', url: MEDIA_ASSETS.studioHeadphones },
  { label: 'Ev & Yaşam', category: 'Ev & Yaşam', url: MEDIA_ASSETS.espressoBar },
];

const REEL_CATEGORIES: ReelCategory[] = [
  'Kozmetik',
  'Teknoloji',
  'Moda',
  'Ev & Yaşam',
];

export const SimplePostView: React.FC = () => {
  const { publishVideoPost, pushToast } = useComflu();

  const [videoUrl, setVideoUrl] = useState('');
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [coverUrl, setCoverUrl] = useState<string>(COVERS[0].url);
  const [category, setCategory] = useState<ReelCategory>('Kozmetik');
  const [title, setTitle] = useState('');
  const [productName, setProductName] = useState('');
  const [variant, setVariant] = useState('');
  const [price, setPrice] = useState('1490');
  const [isScanningFrame, setIsScanningFrame] = useState(false);

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setBlobUrl(url);
    setFileName(file.name);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
    pushToast('Video hazır', file.name, 'brand');
  };

  const handleAutoDetectFromCover = async () => {
    setIsScanningFrame(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 768;
          const scale = img.width > maxW ? maxW / img.width : 1;
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Canvas error'));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => reject(new Error('Image load error'));
        img.src = coverUrl;
      });

      const outcome = await scanProductFromImage(dataUrl);
      if (outcome.ok && 'result' in outcome) {
        const detected = outcome.result;
        setProductName(detected.name);
        if (detected.variant) setVariant(detected.variant);
        setCategory(detected.category);
        if (!title.trim()) setTitle(detected.name);
        const lowest = detected.offers?.[0]?.price;
        if (lowest) setPrice(String(Math.round(lowest)));
        pushToast(`Tespit Edildi · ${detected.brand}`, 'Mağaza bağlantıları otomatik eklendi', 'emerald');
      } else if ('error' in outcome) {
        pushToast('Ürün bilgisi girin', outcome.error, 'default');
      }
    } catch {
      pushToast('Ürün bilgisi girin', 'Mağaza bağlantıları için ürün adını yazın.', 'default');
    } finally {
      setIsScanningFrame(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanProduct = productName.trim() || 'Öne Çıkan Ürün';
    const numericPrice = Math.max(99, Number(price) || 1490);
    const postId = `vid-user-${Date.now()}`;
    const prodId = `${postId}-prod-1`;
    const brand = cleanProduct.split(' ')[0] || 'Marka';

    const taggedProduct: TaggedProduct = {
      id: prodId,
      name: cleanProduct,
      brand,
      variant: variant.trim() || 'Orijinal Sürüm · Doğrulanmış Satıcı',
      category,
      description: 'Videoda etiketlenen ürün için güncel Trendyol, Hepsiburada, Amazon TR ve N11 fiyat karşılaştırması.',
      imageUrl: coverUrl,
      focalPoint: '50% 45%',
      startTime: 0,
      endTime: 24,
      confidence: 98.1,
      hotspot: { x: 24, y: 22, width: 52, height: 38 },
      specs: ['Doğrulanmış Mağazalar', 'En Ucuz Fiyat'],
      priceUpdatedAt: new Date().toISOString(),
      offers: generateStoreOffersForPrice(cleanProduct, numericPrice, prodId),
      alternatives: generateBudgetAlternatives(cleanProduct, numericPrice, prodId),
    };

    const newPost: VideoPost = {
      id: postId,
      title: title.trim() || cleanProduct,
      caption: 'Karedeki ürüne dokunun veya Ürüne Git butonuna basarak en ucuz mağazaya geçin.',
      category,
      creatorName: 'Sen',
      creatorHandle: '@comflu_uye',
      creatorVerified: true,
      creatorBio: 'Comflu içerik üreticisi · Paylaşılan kişisel ürün keşifleri ve fiyat karşılaştırmaları.',
      creatorFollowers: 1240,
      videoUrl: blobUrl || videoUrl.trim() || undefined,
      posterUrl: coverUrl,
      duration: 24,
      viewsCount: 1,
      likesCount: 0,
      comments: [],
      taggedProducts: [taggedProduct],
      createdAt: 'Şimdi',
      isUserCreated: true,
    };

    publishVideoPost(newPost);
  };

  return (
    <div className="flex h-full w-full justify-center overflow-hidden bg-[#F8FAFC]">
      <form
        onSubmit={handleSubmit}
        className="flex h-full w-full max-w-lg flex-col overflow-hidden bg-white sm:my-3.5 sm:h-auto sm:rounded-[28px] sm:border sm:border-slate-200/90 sm:shadow-[0_16px_48px_rgba(15,23,42,0.06)]"
      >
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h1 className="font-display text-lg font-bold tracking-tight text-slate-900">
            Alışveriş Videosu Paylaş
          </h1>
          <p className="text-xs text-slate-500">
            Ürününüzü ekleyin · En ucuz mağaza linkleri otomatik bağlansın
          </p>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Step 1: Video & Cover */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold text-slate-700">
              1. Video ve kapak karesi
            </span>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-4 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-500 hover:bg-blue-50/40">
              <Upload className="h-4 w-4 text-blue-600" />
              <span className="truncate">
                {fileName ? fileName : 'Dikey video seç (MP4 / WebM)'}
              </span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoFile}
                className="hidden"
              />
            </label>

            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Veya doğrudan video bağlantısı yapıştırın (isteğe bağlı)"
                className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {COVERS.map((c) => {
                const selected = coverUrl === c.url;
                return (
                  <button
                    key={c.url}
                    type="button"
                    onClick={() => {
                      setCoverUrl(c.url);
                      setCategory(c.category);
                    }}
                    className={`relative overflow-hidden rounded-xl border-2 transition-all active:scale-95 ${
                      selected
                        ? 'border-blue-600 shadow-sm'
                        : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={c.url}
                      alt={c.label}
                      referrerPolicy="no-referrer"
                      className="h-14 w-full object-cover"
                    />
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Category & Product Details */}
          <div className="space-y-3 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                2. Kategori ve ürün bilgisi
              </span>
              <button
                type="button"
                onClick={handleAutoDetectFromCover}
                disabled={isScanningFrame}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-50"
              >
                <ScanSearch className={`h-3.5 w-3.5 ${isScanningFrame ? 'animate-pulse' : ''}`} />
                <span>{isScanningFrame ? 'Taranıyor...' : 'Kareden Tespit Et'}</span>
              </button>
            </div>

            {/* Category Selector */}
            <div className="grid grid-cols-4 gap-1.5">
              {REEL_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`h-9 rounded-xl text-[11px] font-semibold transition-all active:scale-95 ${
                      active
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Marka ve model (örn. La Roche-Posay Hyalu B5 Serum)"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
            />

            <input
              type="text"
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
              placeholder="Varyant / renk / hacim (örn. 30 ml · Amber Şişe)"
              className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Kısa video başlığı"
                className="h-11 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
              />
              <input
                type="number"
                min={50}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Tahmini Fiyat (₺)"
                className="h-11 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 font-mono text-xs tabular-nums text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-500 focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-white p-4 sm:px-6">
          <button
            type="submit"
            className="h-12 w-full rounded-2xl bg-slate-900 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-600 active:scale-[0.99]"
          >
            Akışta Yayınla
          </button>
        </div>
      </form>
    </div>
  );
};
