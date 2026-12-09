import React, { useState } from 'react';
import { Upload, Link2, ScanSearch, Check } from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { MEDIA_ASSETS } from '../../data/mediaAssets';
import { TaggedProduct, VideoPost } from '../../types/commerce';
import {
  generateBudgetAlternatives,
  generateStoreOffersForPrice,
} from '../../utils/pricing';

const COVERS = [
  { label: 'Studio Audio', url: MEDIA_ASSETS.studioHeadphones },
  { label: 'Espresso', url: MEDIA_ASSETS.espressoBar },
  { label: 'Titanium', url: MEDIA_ASSETS.titaniumWatch },
  { label: 'Desk Setup', url: MEDIA_ASSETS.deskArchitect },
];

export const SimplePostView: React.FC = () => {
  const { publishVideoPost, pushToast } = useComflu();

  const [videoUrl, setVideoUrl] = useState('');
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [coverUrl, setCoverUrl] = useState<string>(COVERS[0].url);
  const [title, setTitle] = useState('');
  const [productName, setProductName] = useState('');
  const [price, setPrice] = useState('149');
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
    pushToast('Video ready', file.name, 'cyan');
  };

  // Capture a frame from the selected cover image and run real /api/visual-search
  const handleAutoDetectFromCover = async () => {
    setIsScanningFrame(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not load frame'));
        img.src = coverUrl;
      });

      const canvas = document.createElement('canvas');
      const maxW = 720;
      const scale = img.width > maxW ? maxW / img.width : 1;
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);

      const response = await fetch('/api/visual-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType: 'image/jpeg' }),
      });
      const payload = await response.json();

      if (!response.ok || !payload?.success || !payload?.result) {
        throw new Error(payload?.error || 'Auto-detect unavailable right now.');
      }

      const detected = payload.result;
      setProductName(detected.name || 'Featured Product');
      if (!title.trim()) setTitle(detected.name || 'Shoppable Reel');
      const lowest = detected.offers?.[0]?.price;
      if (lowest) setPrice(String(Math.round(lowest)));
      pushToast(`Identified · ${detected.brand}`, 'Retailer links ready to publish', 'cyan');
    } catch (err: any) {
      pushToast('Detection failed', err?.message || 'Enter product details manually.', 'amber');
    } finally {
      setIsScanningFrame(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanProduct = productName.trim() || 'Featured Product';
    const numericPrice = Math.max(10, Number(price) || 99);
    const postId = `vid-user-${Date.now()}`;
    const prodId = `${postId}-prod-1`;
    const brand = cleanProduct.split(' ')[0] || 'Featured';

    const taggedProduct: TaggedProduct = {
      id: prodId,
      name: cleanProduct,
      brand,
      category: 'Featured',
      description: 'Tagged in Reel with live retailer links and cheaper alternatives.',
      imageUrl: coverUrl,
      focalPoint: '50% 45%',
      startTime: 0,
      endTime: 24,
      confidence: 97.5,
      hotspot: { x: 24, y: 22, width: 52, height: 38 },
      specs: ['Direct Store Links', 'Verified Cheapest'],
      offers: generateStoreOffersForPrice(cleanProduct, numericPrice, prodId),
      alternatives: generateBudgetAlternatives(cleanProduct, numericPrice, prodId),
    };

    const newPost: VideoPost = {
      id: postId,
      title: title.trim() || cleanProduct,
      caption: 'Tap any item or Shop to jump straight to the cheapest verified store.',
      creatorName: 'You',
      creatorHandle: '@creator',
      creatorVerified: true,
      videoUrl: blobUrl || videoUrl.trim() || undefined,
      posterUrl: coverUrl,
      duration: 24,
      viewsCount: 1,
      likesCount: 0,
      comments: [],
      taggedProducts: [taggedProduct],
      createdAt: 'Just now',
      isUserCreated: true,
    };

    publishVideoPost(newPost);
  };

  return (
    <div className="flex h-full w-full justify-center overflow-hidden bg-[#09090B]">
      <form
        onSubmit={handleSubmit}
        className="flex h-full w-full max-w-lg flex-col overflow-hidden"
      >
        <div className="border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <h1 className="font-display text-lg font-semibold tracking-tight text-zinc-50">
            Post a Shoppable Reel
          </h1>
          <p className="text-xs text-zinc-400">
            Two quick steps · Direct store links &amp; cheaper picks attach automatically
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
          {/* Step 1: Video */}
          <div className="space-y-3">
            <span className="block text-xs font-medium text-zinc-400">
              1. Video &amp; cover frame
            </span>

            <label className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/[0.16] bg-zinc-900/45 px-4 py-4 text-xs font-medium text-zinc-100 transition-colors hover:border-cyan-400/55">
              <Upload className="h-4 w-4 text-cyan-400" />
              <span className="truncate">
                {fileName ? fileName : 'Choose vertical video (MP4 / WebM)'}
              </span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleVideoFile}
                className="hidden"
              />
            </label>

            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Or paste direct video URL (optional)"
                className="h-11 w-full rounded-2xl border border-white/[0.08] bg-zinc-900/60 pl-10 pr-3.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-cyan-400/55"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {COVERS.map((c) => {
                const selected = coverUrl === c.url;
                return (
                  <button
                    key={c.url}
                    type="button"
                    onClick={() => setCoverUrl(c.url)}
                    className={`relative overflow-hidden rounded-xl border transition-all ${
                      selected
                        ? 'border-cyan-400 ring-1 ring-cyan-400/40'
                        : 'border-white/[0.08] opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={c.url}
                      alt={c.label}
                      referrerPolicy="no-referrer"
                      className="h-14 w-full object-cover"
                    />
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-cyan-400 text-zinc-950">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Product */}
          <div className="space-y-3 border-t border-white/[0.07] pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">
                2. Featured product
              </span>
              <button
                type="button"
                onClick={handleAutoDetectFromCover}
                disabled={isScanningFrame}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/[0.08] px-2.5 text-[11px] font-medium text-cyan-300 transition-colors hover:bg-cyan-500/[0.16] disabled:opacity-50"
              >
                <ScanSearch className={`h-3.5 w-3.5 ${isScanningFrame ? 'animate-pulse' : ''}`} />
                <span>{isScanningFrame ? 'Scanning frame...' : 'Detect from frame'}</span>
              </button>
            </div>

            <input
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Product name (e.g. Sony WH-1000XM5)"
              className="h-11 w-full rounded-2xl border border-white/[0.08] bg-zinc-900/60 px-3.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-cyan-400/55"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short reel title"
                className="h-11 rounded-2xl border border-white/[0.08] bg-zinc-900/60 px-3.5 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-cyan-400/55"
              />
              <input
                type="number"
                min={10}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Est. Price ($)"
                className="h-11 rounded-2xl border border-white/[0.08] bg-zinc-900/60 px-3.5 font-mono text-xs tabular-nums text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-cyan-400/55"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.08] p-4 sm:px-6">
          <button
            type="submit"
            className="h-12 w-full rounded-2xl bg-cyan-400 text-sm font-semibold text-zinc-950 transition-colors hover:bg-cyan-300 active:scale-[0.99]"
          >
            Publish to Reels
          </button>
        </div>
      </form>
    </div>
  );
};
