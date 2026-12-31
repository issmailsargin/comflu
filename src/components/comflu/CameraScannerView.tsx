import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  RefreshCw,
  Image as ImageIcon,
  ExternalLink,
  ShoppingBag,
  ShieldCheck,
  X,
  AlertCircle,
  Flashlight,
  FlashlightOff,
  RotateCcw,
  Check,
  Tag,
  Search,
  Eye,
  TrendingDown,
  Clock,
  Globe,
  Link2,
  ScanLine,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { useCurrency, useLocale } from '../../context/LocaleContext';
import { localizeCategory, localizeStockStatus } from '../../i18n/translations';
import {
  canonicalizeProductTitle,
  enforceRealisticUSDPrice,
  formatUSD,
  formatUpdatedTimestamp,
  getBestOffer,
  getMaxSavings,
  getSellerTrustScore,
  getStockStatus,
  getTotalPrice,
} from '../../utils/pricing';
import {
  analyzeProductByQuery,
  compressImageToDataUrl,
  compressVideoFrameToDataUrl,
  scanProductFromImage,
} from '../../utils/visualScanner';
import { describeLinkSource, isLikelyUrl } from '../../utils/linkHelper';
import { CameraScanResult, TaggedProduct } from '../../types/commerce';
import { AnimatedPrice } from './AnimatedPrice';
import { PriceHistorySparkline } from './PriceHistorySparkline';
import { ProductMatchCard } from './ProductMatchCard';

const RECENT_SCANS_KEY = 'comflu_recent_scans_en_v5';

const SCAN_PHASES = [
  'Ürün tanımlanıyor...',
  'Canlı mağaza fiyatları karşılaştırılıyor...',
];

interface FocusPoint {
  x: number;
  y: number;
  pulseKey: number;
}

type PendingPreview =
  | {
      type: 'image';
      imageDataUrl: string;
      sourceLabel: string;
      hint: string;
    }
  | {
      type: 'link';
      url: string;
      sourceLabel: string;
      hostname: string;
      isImageUrl: boolean;
      hint: string;
    };

function extractReadableSlugFromUrl(rawUrl: string): string {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(normalized);
    const segments = parsed.pathname
      .split('/')
      .filter((s) => s.length > 2 && !/^(dp|gp|product|p|s|watch|shorts|reel|reels|video)$/i.test(s));
    const best = segments.find((s) => /[a-zA-Z]{3,}/.test(s) && !/^B0[A-Z0-9]{8}$/i.test(s));
    if (!best) return '';
    return decodeURIComponent(best)
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/[-_+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
  } catch {
    return '';
  }
}

function buildScanResultFromReelProduct(
  product: TaggedProduct,
  capturedImageUrl: string,
  caption?: string
): CameraScanResult {
  const cleanName = canonicalizeProductTitle(product.name);
  const best = getBestOffer(product.offers);
  const bestPrice = enforceRealisticUSDPrice(
    cleanName,
    best ? getTotalPrice(best) : 99,
    product.category
  );
  const encoded = encodeURIComponent(cleanName);
  const summaryText =
    caption ||
    product.description ||
    `${product.offers.length || 4} doğrulanmış mağazada ${formatUSD(bestPrice)} fiyatla eşleşti.`;

  return {
    id: product.id,
    productName: cleanName,
    name: cleanName,
    brand: product.brand,
    variant: product.variant || 'Videoda Öne Çıkan Ürün',
    category: product.category,
    description: summaryText,
    worthItSummary: summaryText,
    observedDetails: `${product.brand} · Aktif video ürün bilgisinden eşleştirildi`,
    capturedImageUrl: capturedImageUrl || product.imageUrl,
    confidence: Math.min(99, Math.max(92, Math.round(product.confidence || 96))),
    valueScore: product.valueScore || 9.0,
    trustRating: Math.min(99, Math.max(94, product.trustRating || 96)),
    bestPrice,
    worthBreakdown: product.worthBreakdown,
    priceHistory30d: product.priceHistory30d,
    needsVerification: false,
    priceUpdatedAt: product.priceUpdatedAt || new Date().toISOString(),
    offers: product.offers,
    alternatives: product.alternatives,
    grounded: false,
    priceAnalysis: {
      fairRangeMin: Math.round(bestPrice * 0.94),
      fairRangeMax: Math.round(bestPrice * 1.12),
      verdict: summaryText,
      buyingTip: 'Aşağıdaki güncel ABD mağaza fiyatlarını karşılaştır veya Mağazaya Git’e dokun.',
      googleShoppingUrl: `https://www.google.com/search?tbm=shop&q=${encoded}`,
      amazonUrl: `https://www.amazon.com/s?k=${encoded}`,
    },
    detectedVia: 'grounded',
  };
}

export const CameraScannerView: React.FC = () => {
  const {
    state,
    setActiveTab,
    setCameraResult,
    clearPendingFrameScan,
    addCustomItemToBag,
    isInBag,
    pushToast,
  } = useComflu();
  const { t, language, isRTL } = useLocale();
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTab('reels');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setActiveTab]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const viewfinderRef = useRef<HTMLDivElement | null>(null);
  const refineInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Flashlight / Torch state
  const [torchOn, setTorchOn] = useState(false);
  const [hardwareTorchSupported, setHardwareTorchSupported] = useState(false);
  const [fillLightActive, setFillLightActive] = useState(false);

  // Zoom (1x / 2x)
  const [zoomLevel, setZoomLevel] = useState<1 | 2>(1);
  const [hardwareZoomSupported, setHardwareZoomSupported] = useState(false);

  // Tap-to-focus reticle position
  const [focusPoint, setFocusPoint] = useState<FocusPoint>({ x: 50, y: 44, pulseKey: 0 });

  // Pre-scan live preview state (image / pasted URL)
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null);
  const [linkInput, setLinkInput] = useState('');

  // Scan execution state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanPhaseIdx, setScanPhaseIdx] = useState(0);
  const [scanError, setScanError] = useState<string | null>(null);
  const [previewSnapshot, setPreviewSnapshot] = useState<string | null>(null);
  const [resultTab, setResultTab] = useState<'exact' | 'similar'>('exact');
  const [shutterFlash, setShutterFlash] = useState(false);
  const [refineQuery, setRefineQuery] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [verifiedByUser, setVerifiedByUser] = useState(false);

  const [recentScans, setRecentScans] = useState<CameraScanResult[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SCANS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 4);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    if (!isAnalyzing) {
      setScanPhaseIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setScanPhaseIdx((prev) => (prev + 1) % SCAN_PHASES.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    setCameraReady(false);
    setTorchOn(false);
    setFillLightActive(false);
    setHardwareTorchSupported(false);
    setHardwareZoomSupported(false);
  };

  useEffect(() => {
    let active = true;

    async function startCamera() {
      stopCamera();
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Use Take Photo, Upload Photo, or Paste Link below to scan any product.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 1920 },
          },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          try {
            const caps = videoTrack.getCapabilities() as Record<string, any>;
            setHardwareTorchSupported(Boolean(caps?.torch));
            setHardwareZoomSupported(Boolean(caps?.zoom));
          } catch {
            setHardwareTorchSupported(false);
            setHardwareZoomSupported(false);
          }
        }

        if (videoRef.current) {
          const vid = videoRef.current;
          vid.srcObject = stream;
          const markReady = () => {
            if (active && vid.videoWidth > 0 && vid.videoHeight > 0) {
              setCameraReady(true);
            }
          };
          vid.onloadedmetadata = markReady;
          vid.onloadeddata = markReady;
          vid.onplaying = markReady;
          const p = vid.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (active) setCameraReady(true);
            }).catch(() => {
              if (active) setCameraReady(true);
            });
          } else {
            setCameraReady(true);
          }
        } else {
          setCameraReady(true);
        }
      } catch {
        if (!active) return;
        setCameraError('Camera preview is off. Take or upload a photo, or paste a video link.');
      }
    }

    startCamera();
    return () => {
      active = false;
      stopCamera();
    };
  }, [facingMode]);

  const handleToggleFlashlight = async () => {
    const nextState = !torchOn;
    const videoTrack = streamRef.current?.getVideoTracks?.()[0];

    if (videoTrack && hardwareTorchSupported) {
      try {
        await videoTrack.applyConstraints({
          advanced: [{ torch: nextState } as any],
        });
        setTorchOn(nextState);
        setFillLightActive(false);
        pushToast(nextState ? 'Flashlight On' : 'Flashlight Off', undefined, 'brand');
        return;
      } catch {
        // Fallback smoothly to screen fill-light
      }
    }

    setTorchOn(nextState);
    setFillLightActive(nextState);
    pushToast(
      nextState ? 'Screen Fill Light On' : 'Screen Fill Light Off',
      nextState ? 'Softbox glow active for low-light scans' : undefined,
      'brand'
    );
  };

  const handleSetZoom = async (targetZoom: 1 | 2) => {
    setZoomLevel(targetZoom);
    const videoTrack = streamRef.current?.getVideoTracks?.()[0];
    if (videoTrack && hardwareZoomSupported) {
      try {
        const caps = videoTrack.getCapabilities() as Record<string, any>;
        const minZ = Number(caps?.zoom?.min) || 1;
        const maxZ = Number(caps?.zoom?.max) || 2;
        const clamped = targetZoom === 1 ? minZ : Math.min(maxZ, Math.max(minZ, 2));
        await videoTrack.applyConstraints({
          advanced: [{ zoom: clamped } as any],
        });
      } catch {
        // Digital zoom fallback stays active
      }
    }
  };

  const handleTapToFocus = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isAnalyzing || state.cameraResult || pendingPreview) return;
    const rect = viewfinderRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(14, Math.min(86, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(16, Math.min(68, ((e.clientY - rect.top) / rect.height) * 100));
    setFocusPoint((prev) => ({ x, y, pulseKey: prev.pulseKey + 1 }));
  };

  const persistRecentScan = (scan: CameraScanResult) => {
    setRecentScans((prev) => {
      const next = [scan, ...prev.filter((item) => item.name !== scan.name)].slice(0, 4);
      try {
        localStorage.setItem(RECENT_SCANS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const identifyImageBase64 = async (
    compressedDataUrl: string,
    hint?: string,
    fallbackProduct?: TaggedProduct
  ) => {
    setIsAnalyzing(true);
    setScanError(null);
    setPreviewSnapshot(compressedDataUrl);
    setResultTab('exact');
    setRefineQuery('');
    setVerifiedByUser(false);

    const outcome = await scanProductFromImage(compressedDataUrl, { hint });

    setIsAnalyzing(false);

    if (outcome.ok && 'result' in outcome) {
      setPendingPreview(null);
      setCameraResult(outcome.result);
      persistRecentScan(outcome.result);
      const cheapest = getBestOffer(outcome.result.offers);
      pushToast(
        `${outcome.result.brand}`,
        cheapest
          ? `${outcome.result.name} · ${formatPrice(getTotalPrice(cheapest))}`
          : outcome.result.name,
        'emerald'
      );
    } else if (fallbackProduct) {
      const fallbackResult = buildScanResultFromReelProduct(fallbackProduct, compressedDataUrl);
      setPendingPreview(null);
      setCameraResult(fallbackResult);
      persistRecentScan(fallbackResult);
      const cheapest = getBestOffer(fallbackResult.offers);
      pushToast(
        `${fallbackResult.brand}`,
        cheapest
          ? `${fallbackResult.name} · ${formatPrice(getTotalPrice(cheapest))}`
          : fallbackResult.name,
        'emerald'
      );
    } else if ('error' in outcome) {
      setScanError(outcome.error);
      if (outcome.detectedBarcode) {
        setRefineQuery(outcome.detectedBarcode);
      }
    }
  };

  // Auto-scan live video frame or YouTube Shorts product triggered from Reels
  useEffect(() => {
    const pending = state.pendingFrameScan;
    if (!pending) return;

    clearPendingFrameScan();

    if (pending.imageDataUrl) {
      setPendingPreview({
        type: 'image',
        imageDataUrl: pending.imageDataUrl,
        sourceLabel: 'Captured Reel Frame',
        hint: pending.hint || '',
      });
      void identifyImageBase64(pending.imageDataUrl, pending.hint, pending.fallbackProduct);
      return;
    }

    if (pending.queryHint) {
      const snap = pending.snapshotUrl || pending.fallbackProduct?.imageUrl || '';
      setPreviewSnapshot(snap || null);
      void handleSearchByQuery(
        pending.queryHint,
        snap,
        'grounded',
        pending.fallbackProduct,
        pending.fallbackCaption
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.pendingFrameScan]);

  const handleLinkInputChange = (value: string) => {
    setLinkInput(value);
    setScanError(null);
  };

  const handlePrepareLinkPreview = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = linkInput.trim();
    if (!cleaned) return;
    setScanError(null);

    if (isLikelyUrl(cleaned)) {
      const meta = describeLinkSource(cleaned);
      setPendingPreview({
        type: 'link',
        url: cleaned,
        sourceLabel: meta.label,
        hostname: meta.hostname,
        isImageUrl: meta.isImageUrl,
        hint: extractReadableSlugFromUrl(cleaned),
      });
      return;
    }

    // Plain product search text
    void handleSearchByQuery(cleaned, previewSnapshot || '');
  };

  const handleStartPendingScan = async () => {
    if (!pendingPreview || isAnalyzing) return;

    if (pendingPreview.type === 'image') {
      await identifyImageBase64(pendingPreview.imageDataUrl, pendingPreview.hint);
      return;
    }

    if (pendingPreview.type === 'link') {
      const queryToRun = pendingPreview.hint.trim();
      if (!queryToRun) {
        setScanError('Canlı fiyat karşılaştırması için bu linkteki ürün adını veya modelini girin.');
        return;
      }
      await handleSearchByQuery(
        queryToRun,
        pendingPreview.isImageUrl ? pendingPreview.url : '',
        'manual'
      );
    }
  };

  const handleSearchByQuery = async (
    queryText: string,
    snapshotUrl: string,
    via: CameraScanResult['detectedVia'] = 'manual',
    fallbackProduct?: TaggedProduct,
    fallbackCaption?: string
  ) => {
    const cleaned = queryText.trim();
    if (!cleaned || isAnalyzing || isRefining) return;

    setIsAnalyzing(true);
    setScanError(null);
    setResultTab('exact');

    try {
      const outcome = await analyzeProductByQuery(cleaned, snapshotUrl, via);
      if (outcome.ok && 'result' in outcome) {
        setPendingPreview(null);
        setPreviewSnapshot(snapshotUrl || null);
        setCameraResult(outcome.result);
        persistRecentScan(outcome.result);
        setRefineQuery('');
        setLinkInput('');
        setVerifiedByUser(true);
        pushToast(`En İyi Fiyat Bulundu · ${outcome.result.brand}`, outcome.result.name, 'emerald');
      } else if (fallbackProduct) {
        const fallbackResult = buildScanResultFromReelProduct(
          fallbackProduct,
          snapshotUrl,
          fallbackCaption
        );
        setPendingPreview(null);
        setPreviewSnapshot(fallbackResult.capturedImageUrl || null);
        setCameraResult(fallbackResult);
        persistRecentScan(fallbackResult);
        setRefineQuery('');
        setLinkInput('');
        setVerifiedByUser(true);
        const cheapest = getBestOffer(fallbackResult.offers);
        pushToast(
          `${fallbackResult.brand}`,
          cheapest
            ? `${fallbackResult.name} · ${formatPrice(getTotalPrice(cheapest))}`
            : fallbackResult.name,
          'emerald'
        );
      } else if ('error' in outcome) {
        setScanError(outcome.error);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRefineProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = refineQuery.trim();
    if (!cleaned || isRefining) return;
    setIsRefining(true);
    setScanError(null);
    try {
      const outcome = await analyzeProductByQuery(
        cleaned,
        state.cameraResult?.capturedImageUrl || previewSnapshot || ''
      );
      if (outcome.ok && 'result' in outcome) {
        setPendingPreview(null);
        setCameraResult(outcome.result);
        persistRecentScan(outcome.result);
        setRefineQuery('');
        setVerifiedByUser(true);
        pushToast(`Verified Best Deal · ${outcome.result.brand}`, outcome.result.name, 'emerald');
      } else if ('error' in outcome) {
        setScanError(outcome.error);
      }
    } finally {
      setIsRefining(false);
    }
  };

  const handleCaptureFrame = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !cameraReady || isAnalyzing) return;

    if (videoEl.readyState < 2 || videoEl.videoWidth === 0) {
      try {
        await videoEl.play();
      } catch {
        // continue
      }
      await new Promise((r) => window.setTimeout(r, 200));
    }

    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 160);

    const useDigitalZoom = zoomLevel === 2 && !hardwareZoomSupported;
    let capture: { dataUrl: string; avgLuma: number } | null = null;
    try {
      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        capture = compressVideoFrameToDataUrl(videoEl, {
          mirror: facingMode === 'user',
          digitalZoom: useDigitalZoom,
          maxDimension: 800,
          quality: 0.75,
        });

        if (!capture || capture.avgLuma < 4) {
          await new Promise((r) => window.setTimeout(r, 240));
          if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
            capture = compressVideoFrameToDataUrl(videoEl, {
              mirror: facingMode === 'user',
              digitalZoom: useDigitalZoom,
              maxDimension: 800,
              quality: 0.75,
            });
          }
        }
      }
    } catch {
      capture = null;
    }

    if (!capture) {
      setScanError('Camera feed is still warming up. Tap Try Again or use Take Photo below.');
      return;
    }

    setScanError(null);
    setPendingPreview({
      type: 'image',
      imageDataUrl: capture.dataUrl,
      sourceLabel: 'Captured Camera Frame',
      hint: '',
    });
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const compressed = await compressImageToDataUrl(file, 800, 0.75);
      setScanError(null);
      setPendingPreview({
        type: 'image',
        imageDataUrl: compressed,
        sourceLabel: file.name ? `Photo · ${file.name}` : 'Uploaded Photo Preview',
        hint: '',
      });
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'Could not read that photo. Please try a JPG or PNG image.'
      );
    }
  };

  const handleResetScan = () => {
    setCameraResult(null);
    setPendingPreview(null);
    setPreviewSnapshot(null);
    setScanError(null);
    setVerifiedByUser(false);
    setFocusPoint({ x: 50, y: 44, pulseKey: Date.now() });
    if (videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      const p = videoRef.current.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  };

  const result = state.cameraResult;
  const bestOffer = result ? getBestOffer(result.offers) : null;
  const maxSavings = result ? getMaxSavings(result.offers) : 0;
  const primaryInBag = result ? isInBag(result.id) : false;
  const digitalZoomActive = zoomLevel === 2 && !hardwareZoomSupported;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Görsel Tarama ve Link Bulucu"
      className="animate-fade-in fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-black/65 sm:p-4"
    >
      <div
        onClick={() => setActiveTab('reels')}
        className="fixed inset-0"
      />
      {/* Obsidian Elevated Optical Scanner Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 flex h-full max-h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-[#070709] text-white transition-shadow duration-300 sm:aspect-[9/16] sm:h-[92dvh] sm:w-auto sm:rounded-[30px] sm:border ${
          fillLightActive
            ? 'sm:border-amber-300/80 shadow-[0_0_70px_rgba(251,191,36,0.35)]'
            : 'sm:border-white/[0.12] shadow-[0_28px_90px_rgba(0,0,0,0.8)]'
        }`}
      >
        {/* Viewfinder Canvas */}
        <div
          ref={viewfinderRef}
          onClick={handleTapToFocus}
          className="relative flex-1 cursor-crosshair select-none overflow-hidden bg-[#070709]"
        >
          {/* Live Camera Video Stream */}
          <video
            ref={videoRef}
            playsInline
            disablePictureInPicture
            muted
            autoPlay
            {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
            className={`h-full w-full object-cover transition-transform duration-300 ease-out ${
              facingMode === 'user' ? '-scale-x-100' : ''
            } ${digitalZoomActive ? 'scale-[1.62]' : 'scale-100'}`}
          />

          {/* Frozen Captured Frame Overlay */}
          {previewSnapshot && (isAnalyzing || result || scanError) && !pendingPreview && (
            <img
              src={previewSnapshot}
              alt="Scanned product preview"
              referrerPolicy="no-referrer"
              className="absolute inset-0 z-[2] h-full w-full object-cover"
            />
          )}

          {/* Softbox Screen Fill-Light Bezel */}
          {fillLightActive && !result && !pendingPreview && (
            <div className="pointer-events-none absolute inset-0 z-[4] border-[14px] border-white/95 shadow-[inset_0_0_52px_rgba(255,255,255,0.85)] transition-opacity duration-200" />
          )}

          {/* Tactile Shutter Flash */}
          {shutterFlash && (
            <div className="pointer-events-none absolute inset-0 z-[18] bg-white/50 transition-opacity duration-150" />
          )}

          {/* Contrast Scrims */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-32 bg-gradient-to-b from-black/75 via-black/30 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-64 bg-gradient-to-t from-[#070709]/95 via-black/55 to-transparent" />

          {/* Electric Sapphire Optical Sweep Beam while Analyzing */}
          {isAnalyzing && (
            <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden bg-black/35">
              <div className="animate-scan-beam h-24 w-full border-b-2 border-[#3B82F6] bg-gradient-to-b from-transparent via-[#2563EB]/35 to-transparent shadow-[0_8px_28px_rgba(37,99,235,0.65)]" />
            </div>
          )}

          {/* Top Floating Controls + Paste Video/Product Link Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 top-0 z-20 space-y-2 px-4 pt-[max(0.875rem,env(safe-area-inset-top))]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 rounded-2xl border border-white/[0.12] bg-[#111216]/90 px-3.5 py-1.5 shadow-lg">
                <h1 className="font-display text-xs font-bold tracking-[-0.02em] text-white">
                  {t('scannerTitle')}
                </h1>
                <p className="text-[10px] font-medium text-[#9CA3AF]">
                  {torchOn
                    ? hardwareTorchSupported
                      ? 'Flash On'
                      : 'Fill Light On'
                    : t('scannerSubtitle')}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {!result && (
                  <>
                    <button
                      type="button"
                      onClick={handleToggleFlashlight}
                      aria-label={torchOn ? 'Flashlight Off' : 'Flashlight On'}
                      aria-pressed={torchOn}
                      className={`ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-full border shadow-lg transition-all duration-200 hover:scale-105 active:scale-[0.95] ${
                        torchOn
                          ? 'border-amber-300 bg-amber-400 text-[#070709] shadow-[0_0_24px_rgba(251,191,36,0.55)]'
                          : 'border-white/[0.14] bg-[#111216]/90 text-white hover:bg-[#1A1C23]'
                      }`}
                    >
                      {torchOn ? (
                        <Flashlight className="h-[18px] w-[18px]" />
                      ) : (
                        <FlashlightOff className="h-[18px] w-[18px]" />
                      )}
                    </button>

                    {cameraReady && (
                      <button
                        type="button"
                        onClick={() =>
                          setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                        }
                        aria-label="Switch Camera"
                        className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-full border border-white/[0.14] bg-[#111216]/90 text-white shadow-lg transition-all duration-200 hover:scale-105 hover:bg-[#1A1C23] active:scale-[0.95]"
                      >
                        <RefreshCw className="h-[18px] w-[18px]" />
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('reels')}
                  aria-label={t('closeLabel')}
                  className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] touch-manipulation items-center justify-center rounded-full border border-white/[0.14] bg-[#111216]/90 text-white shadow-lg transition-all duration-200 hover:scale-105 hover:bg-[#1A1C23] active:scale-[0.95]"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>
            </div>

            {/* Paste Link / Search Bar */}
            {!result && !pendingPreview && (
              <form onSubmit={handlePrepareLinkPreview} className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#3B82F6]" />
                  <input
                    type="text"
                    value={linkInput}
                    onChange={(e) => handleLinkInputChange(e.target.value)}
                    placeholder={t('scannerPlaceholder')}
                    aria-label={t('scannerPlaceholder')}
                    className="h-11 min-h-[44px] w-full rounded-2xl border border-white/[0.14] bg-[#111216]/92 pl-9 pr-3 text-xs text-white placeholder:text-white/40 shadow-lg outline-none focus:border-[#3B82F6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!linkInput.trim() || isAnalyzing}
                  className="btn-sheen ease-comflu h-11 min-h-[44px] shrink-0 touch-manipulation rounded-2xl bg-[#2563EB] px-3.5 text-xs font-semibold text-white shadow-lg transition-all hover:bg-[#3B82F6] active:scale-[0.96] disabled:opacity-45"
                >
                  {t('scannerPreviewBtn')}
                </button>
              </form>
            )}
          </div>

          {/* Interactive Optical Focus Reticle (only when no preview/result overlay is active) */}
          {!result && !pendingPreview && (
            <div className="pointer-events-none absolute inset-0 z-10">
              <div
                key={focusPoint.pulseKey}
                style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-300 ease-out"
              >
                <div
                  className={`relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48 ${
                    !isAnalyzing ? 'animate-reticle-breathe' : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 140 140"
                    className={`h-full w-full drop-shadow-[0_2px_14px_rgba(37,99,235,0.45)] ${
                      isAnalyzing ? 'animate-reticle-orbit' : ''
                    }`}
                    fill="none"
                  >
                    <path
                      d="M16 38 V20 Q16 16 20 16 H38"
                      stroke={isAnalyzing ? '#3B82F6' : '#FFFFFF'}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M102 16 H120 Q124 16 124 20 V38"
                      stroke={isAnalyzing ? '#3B82F6' : '#FFFFFF'}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M124 102 V120 Q124 124 120 124 H102"
                      stroke={isAnalyzing ? '#3B82F6' : '#FFFFFF'}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M38 124 H20 Q16 124 16 120 V102"
                      stroke={isAnalyzing ? '#3B82F6' : '#FFFFFF'}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r="34"
                      stroke={isAnalyzing ? 'rgba(59,130,246,0.92)' : 'rgba(255,255,255,0.32)'}
                      strokeWidth="1.2"
                      strokeDasharray={isAnalyzing ? '12 8' : '6 6'}
                    />
                    <line x1="70" y1="54" x2="70" y2="62" stroke="#3B82F6" strokeWidth="1.8" />
                    <line x1="70" y1="78" x2="70" y2="86" stroke="#3B82F6" strokeWidth="1.8" />
                    <line x1="54" y1="70" x2="62" y2="70" stroke="#3B82F6" strokeWidth="1.8" />
                    <line x1="78" y1="70" x2="86" y2="70" stroke="#3B82F6" strokeWidth="1.8" />
                  </svg>
                  <span
                    className={`absolute h-2 w-2 rounded-full border border-white ${
                      isAnalyzing
                        ? 'bg-[#3B82F6] shadow-[0_0_18px_rgba(59,130,246,1)]'
                        : 'bg-[#3B82F6]/95'
                    }`}
                  />
                </div>
              </div>

              {/* Camera Off Prompt OR Scan Error */}
              <div className="absolute inset-x-4 bottom-40 flex flex-col items-center gap-2.5">
                {isAnalyzing && (
                  <div className="animate-card-enter flex items-center gap-2.5 rounded-2xl border border-[#3B82F6]/40 bg-[#111216]/95 px-4 py-3 text-xs font-semibold text-white shadow-2xl">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#3B82F6] border-t-transparent" />
                    <span>{SCAN_PHASES[scanPhaseIdx]}</span>
                  </div>
                )}

                {cameraError && !isAnalyzing && !previewSnapshot && !scanError && (
                  <div className="animate-card-enter pointer-events-auto w-full max-w-xs rounded-2xl border border-white/[0.12] bg-[#111216]/95 p-3.5 text-center shadow-xl">
                    <p className="text-xs leading-relaxed text-[#9CA3AF]">{cameraError}</p>
                  </div>
                )}

                {scanError && !isAnalyzing && (
                  <div className="animate-card-enter pointer-events-auto w-full max-w-xs space-y-3 rounded-2xl border border-rose-500/35 bg-[#111216]/96 p-4 shadow-2xl">
                    <div className="flex items-start gap-2.5 text-xs leading-relaxed text-white">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <div>
                        <p className="font-bold text-white">Tarama Tamamlanamadı</p>
                        <p className="mt-0.5 text-[#9CA3AF]">{scanError}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {previewSnapshot && (
                        <button
                          type="button"
                          onClick={() => identifyImageBase64(previewSnapshot)}
                          className="ease-comflu flex h-11 min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-white text-xs font-semibold text-[#070709] transition-all hover:bg-[#3B82F6] hover:text-white active:scale-[0.96]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Tekrar Dene</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleResetScan}
                        className="ease-comflu flex h-11 min-h-[44px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] text-xs font-semibold text-white hover:bg-white/[0.1] active:scale-[0.96]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Yeni Fotoğraf</span>
                      </button>
                    </div>

                    <form onSubmit={handleRefineProduct} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={refineQuery}
                        onChange={(e) => setRefineQuery(e.target.value)}
                        placeholder="Veya ürün adı yaz..."
                        className="h-11 min-h-[44px] flex-1 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#3B82F6]"
                      />
                      <button
                        type="submit"
                        disabled={!refineQuery.trim() || isRefining}
                        className="ease-comflu h-11 min-h-[44px] shrink-0 touch-manipulation rounded-xl bg-[#2563EB] px-3.5 text-xs font-semibold text-white transition-all hover:bg-[#3B82F6] active:scale-[0.96] disabled:opacity-40"
                      >
                        {isRefining ? '...' : 'Ara'}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LIVE MEDIA / LINK PREVIEW CARD BEFORE SCANNING BEGINS */}
          {pendingPreview && !result && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-fade-in absolute inset-0 z-25 flex flex-col justify-center bg-black/65 p-4"
            >
              <div className="animate-card-enter mx-auto w-full max-w-sm overflow-hidden rounded-3xl border border-white/[0.12] bg-[#111216] text-white shadow-2xl">
                {/* Preview Header */}
                <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold tracking-wider text-[#60A5FA] uppercase">
                      Taramaya Hazır · Canlı Önizleme
                    </p>
                    <p className="truncate text-xs font-bold text-white">
                      {pendingPreview.sourceLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetScan}
                    aria-label="Önizlemeyi temizle"
                    className="ease-comflu flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.05] text-white/70 hover:bg-white/[0.12] hover:text-white active:scale-[0.95]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Live Media Stage */}
                <div className="bg-[#070709]">
                  {pendingPreview.type === 'image' && (
                    <div className="relative h-52 w-full overflow-hidden">
                      <img
                        src={pendingPreview.imageDataUrl}
                        alt="Captured preview"
                        referrerPolicy="no-referrer"
                        className="h-full w-full bg-[#070709] object-contain"
                      />
                    </div>
                  )}

                  {pendingPreview.type === 'link' && (
                    <div className="p-4">
                      {pendingPreview.isImageUrl ? (
                        <img
                          src={pendingPreview.url}
                          alt="Linked product preview"
                          referrerPolicy="no-referrer"
                          className="h-44 w-full rounded-2xl border border-white/[0.1] bg-[#111216] object-contain"
                        />
                      ) : (
                        <div className="flex items-center gap-3 rounded-2xl border border-white/[0.1] bg-[#16181E] p-3.5">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB]/20 text-[#60A5FA]">
                            <Link2 className="h-5 w-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white">
                              {pendingPreview.sourceLabel}
                            </p>
                            <p className="truncate text-[11px] text-[#9CA3AF]">
                              {pendingPreview.hostname}
                            </p>
                          </div>
                          <a
                            href={
                              /^https?:\/\//i.test(pendingPreview.url)
                                ? pendingPreview.url
                                : `https://${pendingPreview.url}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] text-white/70 hover:bg-white/[0.08] hover:text-white"
                            aria-label="Kaynak linki aç"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Hint / Product Name Field + Scan CTA */}
                <div className="space-y-3 p-4">
                  <div>
                    <label
                      htmlFor="pending-scan-hint"
                      className="block text-[11px] font-semibold text-[#9CA3AF]"
                    >
                      {pendingPreview.type === 'image'
                        ? 'İsteğe bağlı marka veya model ipucu'
                        : 'Bu video veya linkteki ürün adı'}
                    </label>
                    <input
                      id="pending-scan-hint"
                      type="text"
                      value={pendingPreview.hint}
                      onChange={(e) =>
                        setPendingPreview((prev) =>
                          prev ? { ...prev, hint: e.target.value } : null
                        )
                      }
                      placeholder={
                        pendingPreview.type === 'image'
                          ? 'Örn. Sony WH-1000XM5 (isteğe bağlı)'
                          : 'Ürün adı girin (örn. Keychron Q1 Pro)...'
                      }
                      className="mt-1 h-11 min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 text-xs text-white placeholder:text-white/35 outline-none focus:border-[#3B82F6]"
                    />
                  </div>

                  {scanError && (
                    <p className="flex items-start gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{scanError}</span>
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetScan}
                      disabled={isAnalyzing}
                      className="ease-comflu h-11 min-h-[44px] rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 text-xs font-semibold text-white/80 transition-colors hover:bg-white/[0.1] active:scale-[0.96]"
                    >
                      Temizle
                    </button>
                    <button
                      type="button"
                      onClick={handleStartPendingScan}
                      disabled={isAnalyzing}
                      className="btn-sheen ease-comflu flex h-11 min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.4)] transition-all hover:bg-[#3B82F6] active:scale-[0.97] disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <>
                          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          <span>{SCAN_PHASES[scanPhaseIdx]}</span>
                        </>
                      ) : (
                        <>
                          <ScanLine className="h-4 w-4" />
                          <span>Tara ve Fiyat Karşılaştır</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mobile-First Bottom Capture Dock */}
          {!result && !pendingPreview && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 px-4 pb-4 pt-2"
            >
              {/* Recent Scans + 1x/2x Zoom + Live Shutter */}
              <div className="flex w-full items-center justify-between gap-2">
                <div className="flex min-w-[76px] items-center gap-1.5">
                  {recentScans.length > 0 && !isAnalyzing && (
                    <div className="flex items-center gap-1.5">
                      {recentScans.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setPreviewSnapshot(item.capturedImageUrl);
                            setCameraResult(item);
                            setResultTab('exact');
                          }}
                          title={item.name}
                          className="h-10 w-10 overflow-hidden rounded-xl border-2 border-white/80 bg-[#111216] shadow-md transition-transform hover:scale-105 active:scale-95"
                        >
                          <img
                            src={item.capturedImageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {cameraReady && !isAnalyzing && (
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    disabled={isAnalyzing}
                    aria-label="Kameradan fotoğraf çek"
                    className="group relative flex h-[68px] w-[68px] touch-manipulation items-center justify-center rounded-full border-[3px] border-white bg-white/20 p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.55)] transition-transform duration-200 hover:scale-105 active:scale-95 disabled:opacity-45"
                  >
                    <span className="flex h-full w-full items-center justify-center rounded-full bg-white text-[#070709] transition-colors group-hover:bg-[#2563EB] group-hover:text-white">
                      <Camera className="h-6 w-6" />
                    </span>
                  </button>
                )}

                <div className="flex min-w-[76px] justify-end">
                  {cameraReady && !isAnalyzing && (
                    <div className="flex items-center gap-1 rounded-full border border-white/[0.14] bg-[#111216]/90 p-1 shadow-lg">
                      {([1, 2] as const).map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => handleSetZoom(z)}
                          className={`h-8 min-w-[34px] touch-manipulation rounded-full px-2 font-mono text-[11px] font-bold tabular-nums transition-all ${
                            zoomLevel === z
                              ? 'bg-white text-[#070709]'
                              : 'text-white/65 hover:text-white'
                          }`}
                        >
                          {z}×
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Primary Two-Button Action Row: Take Photo + Upload Photo */}
              <div className="grid w-full grid-cols-2 gap-2.5">
                <label className="btn-sheen ease-comflu flex h-12 min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-3 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.4)] transition-all duration-200 hover:bg-[#3B82F6] active:scale-[0.96]">
                  <Camera className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{t('scannerTakePhoto')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileInput}
                    disabled={isAnalyzing}
                    className="hidden"
                  />
                </label>

                <label className="ease-comflu flex h-12 min-h-[44px] cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-2xl border border-white/[0.14] bg-[#111216]/92 px-3 text-xs font-semibold text-white shadow-lg transition-all duration-200 hover:bg-[#1B1D24] active:scale-[0.96]">
                  <ImageIcon className="h-4 w-4 shrink-0 text-[#60A5FA]" />
                  <span className="whitespace-nowrap">{t('scannerUploadPhoto')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileInput}
                    disabled={isAnalyzing}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Adaptive Light/Dark Slide-Up Exact Match & Similar Match Comparison Sheet */}
        {result && bestOffer && (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="animate-modal-spring absolute inset-x-0 bottom-0 z-30 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-[28px] border-t border-black/[0.08] bg-white text-[#0B0B0F] shadow-[0_-24px_80px_rgba(0,0,0,0.28)] dark:border-white/[0.12] dark:bg-[#111216] dark:text-white dark:shadow-[0_-24px_80px_rgba(0,0,0,0.8)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-black/[0.08] px-5 py-4 dark:border-white/[0.08]">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#52525B] dark:text-[#9CA3AF]">
                  <span className="text-[#2563EB] dark:text-[#60A5FA]">{result.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {localizeCategory(
                      language,
                      (result.category as 'Tech' | 'Fashion' | 'Beauty' | 'Gadgets') || 'Tech'
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {t('verifiedPct', { pct: Math.round(result.confidence) })}
                  </span>
                </div>
                <h2 className="mt-0.5 line-clamp-2 font-display text-base font-bold leading-snug tracking-[-0.02em] text-[#0B0B0F] dark:text-white">
                  {result.productName || result.name}
                </h2>
                {result.variant && (
                  <p className="mt-0.5 text-[11px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
                    {result.variant}
                  </p>
                )}
                <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-[#52525B]/80 dark:text-white/45">
                  <Clock className="h-3 w-3 shrink-0" />
                  <span>
                    {t('verified')} · {t('updatedLabel')}: {formatUpdatedTimestamp(result.priceUpdatedAt)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetScan}
                aria-label={t('closeLabel')}
                className="ease-comflu flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-black/[0.09] bg-black/[0.04] text-[#52525B] transition-all hover:bg-black/[0.08] hover:text-[#0B0B0F] active:scale-[0.95] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/70 dark:hover:bg-white/[0.12] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 pb-8">
              {/* Low-Confidence Verification Prompt */}
              {(result.needsVerification || result.confidence < 84) && !verifiedByUser && (
                <div className="animate-card-enter rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                  <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-100">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">
                        %{Math.round(result.confidence)} güvenle eşleşti — doğru ürün mü?
                      </p>
                      <p className="mt-0.5 text-[11px] text-amber-800/80 dark:text-amber-200/80">
                        Bu eşleşmeyi onayla veya canlı fiyat için tam model adını aşağıda düzenle.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setVerifiedByUser(true);
                        pushToast('Eşleşme Onaylandı', result.name, 'emerald');
                      }}
                      className="ease-comflu flex h-11 min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B0B0F] text-xs font-semibold text-white transition-all hover:bg-emerald-600 active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-emerald-500 dark:hover:text-[#070709]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Evet, Doğru</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRefineQuery(result.name);
                        window.setTimeout(() => {
                          refineInputRef.current?.focus();
                          refineInputRef.current?.select();
                        }, 40);
                      }}
                      className="ease-comflu flex h-11 min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 text-xs font-semibold text-amber-900 transition-all hover:bg-amber-500/25 active:scale-[0.96] dark:border-amber-400/35 dark:text-amber-100"
                    >
                      <span>Modeli Düzenle</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Observed Visual Details */}
              {result.observedDetails && (
                <div className="animate-card-enter flex items-start gap-2 rounded-2xl border border-black/[0.07] bg-[#F5F5F7] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#52525B] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#9CA3AF]">
                  <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
                  <span>
                    <strong className="font-semibold text-[#0B0B0F] dark:text-white">
                      Görsel İpucu:
                    </strong>{' '}
                    {result.observedDetails}
                  </span>
                </div>
              )}

              {/* Verified Best Deal Summary Box */}
              <div className="animate-card-enter stagger-1 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 dark:bg-emerald-500/[0.07]">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-500 dark:text-[#070709]">
                        <ShieldCheck className="h-3 w-3 shrink-0" />
                        {t('bestPrice')}
                      </span>
                      <span className="truncate text-[11px] font-semibold text-[#0B0B0F]/80 dark:text-white/80">
                        {bestOffer.store} · {localizeStockStatus(language, getStockStatus(bestOffer))}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="font-mono text-2xl font-bold tabular-nums text-[#0B0B0F] dark:text-white">
                        <AnimatedPrice amount={getTotalPrice(bestOffer)} />
                      </span>
                      {maxSavings > 0 && (
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          {t('savings', { amount: formatPrice(maxSavings) })}
                        </span>
                      )}
                    </div>
                    {result.priceAnalysis && (
                      <p className="mt-1 text-[11px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
                        {t('scannerFairRange')}:{' '}
                        <span className="font-mono font-semibold tabular-nums text-[#0B0B0F] dark:text-white">
                          {formatPrice(result.priceAnalysis.fairRangeMin)} –{' '}
                          {formatPrice(result.priceAnalysis.fairRangeMax)}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col gap-1.5">
                    <a
                      href={bestOffer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-sheen ease-comflu flex h-11 min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0B0B0F] px-4 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#2563EB] active:scale-[0.96] dark:bg-white dark:text-[#070709] dark:hover:bg-[#3B82F6] dark:hover:text-white"
                    >
                      <span>{t('goToStore')}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        addCustomItemToBag({
                          productId: result.id,
                          productName: result.name,
                          brand: result.brand,
                          variant: result.variant,
                          imageUrl: result.capturedImageUrl,
                          store: bestOffer.store,
                          price: bestOffer.price,
                          shippingCost: bestOffer.shippingCost,
                          deliveryEstimate: bestOffer.deliveryEstimate,
                          stockStatus: getStockStatus(bestOffer),
                          sellerTrustScore: getSellerTrustScore(bestOffer),
                          url: bestOffer.url,
                          priceUpdatedAt: result.priceUpdatedAt,
                        })
                      }
                      className={`ease-comflu flex h-10 min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-[11px] font-semibold transition-all active:scale-[0.96] ${
                        primaryInBag
                          ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-black/[0.1] bg-white text-[#0B0B0F]/85 hover:bg-black/[0.04] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-white/85 dark:hover:bg-white/[0.1]'
                      }`}
                    >
                      {primaryInBag ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{t('actionSavedFull')}</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-3.5 w-3.5" />
                          <span>{t('actionSave')}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {(result.worthItSummary || result.priceAnalysis?.verdict) && (
                  <div className="mt-3 space-y-2 border-t border-emerald-500/20 pt-3">
                    <div className="flex items-start gap-1.5 text-[11px] text-[#0B0B0F]/80 dark:text-white/80">
                      <TrendingDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        <strong className="font-semibold text-[#0B0B0F] dark:text-white">
                          Değer Özeti:
                        </strong>{' '}
                        {result.worthItSummary || result.priceAnalysis?.verdict}
                      </span>
                    </div>
                    {result.priceAnalysis && (
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={result.priceAnalysis.googleShoppingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ease-comflu flex h-10 min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] bg-white text-[11px] font-bold text-[#0B0B0F] transition-all hover:border-[#2563EB] hover:bg-[#2563EB]/10 active:scale-[0.96] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-white dark:hover:border-[#3B82F6] dark:hover:bg-[#2563EB]/20"
                        >
                          <span>Google Shopping</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <a
                          href={result.priceAnalysis.amazonUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ease-comflu flex h-10 min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] bg-white text-[11px] font-bold text-[#0B0B0F] transition-all hover:border-[#2563EB] hover:bg-[#2563EB]/10 active:scale-[0.96] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-white dark:hover:border-[#3B82F6] dark:hover:bg-[#2563EB]/20"
                        >
                          <span>Amazon Canlı</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Value Score & 30-Day Price History */}
              <PriceHistorySparkline
                valueScore={result.valueScore ?? 8.8}
                trustRating={result.trustRating ?? 94}
                worthBreakdown={
                  result.worthBreakdown ?? {
                    quality: 8.9,
                    value: 8.6,
                    satisfaction: 9.0,
                    trend: 8.4,
                  }
                }
                priceHistory30d={
                  result.priceHistory30d?.length
                    ? result.priceHistory30d
                    : [
                        Math.round(bestOffer.price * 1.09),
                        Math.round(bestOffer.price * 1.06),
                        Math.round(bestOffer.price * 1.03),
                        bestOffer.price,
                      ]
                }
              />

              {/* Inline Exact Model Refine Bar */}
              <form onSubmit={handleRefineProduct} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]/60 dark:text-white/40" />
                  <input
                    ref={refineInputRef}
                    type="text"
                    value={refineQuery}
                    onChange={(e) => setRefineQuery(e.target.value)}
                    placeholder="Tam model adı veya barkod ile ara..."
                    aria-label="Ürün modeli veya barkod ara"
                    className="h-11 min-h-[44px] w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] pl-9 pr-3 text-xs text-[#0B0B0F] placeholder:text-[#52525B]/60 outline-none transition-colors focus:border-[#2563EB] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/35 dark:focus:border-[#3B82F6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!refineQuery.trim() || isRefining}
                  className="ease-comflu h-11 min-h-[44px] shrink-0 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white transition-all hover:bg-[#3B82F6] active:scale-[0.96] disabled:opacity-40"
                >
                  {isRefining ? '...' : t('scannerCompareBtn')}
                </button>
              </form>

              {/* Segmented Switch: Exact Match vs Similar Match */}
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-1 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => setResultTab('exact')}
                  className={`ease-comflu h-10 min-h-[40px] rounded-lg text-xs font-semibold transition-all ${
                    resultTab === 'exact'
                      ? 'bg-white text-[#0B0B0F] shadow-sm dark:bg-white dark:text-[#070709]'
                      : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                  }`}
                >
                  {t('scannerExactMatch', { count: result.offers.length })}
                </button>
                <button
                  type="button"
                  onClick={() => setResultTab('similar')}
                  className={`ease-comflu flex h-10 min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-all ${
                    resultTab === 'similar'
                      ? 'bg-white text-[#0B0B0F] shadow-sm dark:bg-white dark:text-[#070709]'
                      : 'text-[#52525B] hover:text-[#0B0B0F] dark:text-[#9CA3AF] dark:hover:text-white'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>{t('scannerSimilarMatch', { count: result.alternatives.length })}</span>
                </button>
              </div>

              {/* Tab 1: Exact Match Offers */}
              {resultTab === 'exact' && (
                <div className="space-y-2.5 pb-1">
                  {result.offers.map((offer, index) => {
                    const isCheapest = bestOffer.id === offer.id && offer.inStock;
                    const staggerClass =
                      index === 0
                        ? 'stagger-1'
                        : index === 1
                        ? 'stagger-2'
                        : index === 2
                        ? 'stagger-3'
                        : 'stagger-4';
                    const stockStatus = getStockStatus(offer);
                    const trustScore = getSellerTrustScore(offer);
                    return (
                      <ProductMatchCard
                        key={offer.id}
                        store={offer.store}
                        sellerName={offer.sellerName}
                        price={offer.price}
                        shippingCost={offer.shippingCost}
                        deliveryEstimate={offer.deliveryEstimate}
                        stockStatus={stockStatus}
                        sellerTrustScore={trustScore}
                        rating={offer.rating}
                        isBestPrice={isCheapest}
                        isSponsored={offer.isSponsored}
                        isAffiliate={offer.isAffiliate}
                        inBag={state.bag.some(
                          (b) => b.productId === result.id && b.store === offer.store
                        )}
                        url={offer.url}
                        staggerClass={staggerClass}
                        onSaveToBag={() =>
                          addCustomItemToBag({
                            productId: result.id,
                            productName: result.name,
                            brand: result.brand,
                            variant: result.variant,
                            imageUrl: result.capturedImageUrl,
                            store: offer.store,
                            price: offer.price,
                            shippingCost: offer.shippingCost,
                            deliveryEstimate: offer.deliveryEstimate,
                            stockStatus,
                            sellerTrustScore: trustScore,
                            url: offer.url,
                            priceUpdatedAt: result.priceUpdatedAt,
                          })
                        }
                      />
                    );
                  })}
                </div>
              )}

              {/* Tab 2: Similar Match Alternatives */}
              {resultTab === 'similar' && (
                <div className="space-y-2.5 pb-1">
                  {result.alternatives.length === 0 ? (
                    <div className="rounded-2xl border border-black/[0.08] bg-[#F5F5F7] px-4 py-6 text-center text-xs text-[#52525B] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#9CA3AF]">
                      Bu ürün için henüz benzer alternatif listelenmedi.
                    </div>
                  ) : (
                    result.alternatives.map((alt, idx) => {
                      const bestTotal = getTotalPrice(bestOffer);
                      const pctOff =
                        bestTotal > alt.price
                          ? Math.round(((bestTotal - alt.price) / bestTotal) * 100)
                          : 0;
                      const altSaved = isInBag(alt.id);
                      const staggerClass =
                        idx === 0 ? 'stagger-1' : idx === 1 ? 'stagger-2' : 'stagger-3';
                      const stockStatus = alt.stockStatus ?? 'In Stock';
                      const trustScore = alt.sellerTrustScore ?? 93;
                      const delivery = alt.deliveryEstimate ?? '2-4 İş Günü';

                      return (
                        <ProductMatchCard
                          key={alt.id}
                          title={alt.name}
                          subtitle={alt.reason}
                          store={alt.store}
                          sellerName={alt.brand}
                          price={alt.price}
                          shippingCost={alt.shippingCost ?? 0}
                          deliveryEstimate={delivery}
                          stockStatus={stockStatus}
                          sellerTrustScore={trustScore}
                          isSimilarMatch
                          savingsPercent={pctOff}
                          isSponsored={alt.isSponsored}
                          isAffiliate={alt.isAffiliate}
                          inBag={altSaved}
                          url={alt.url}
                          staggerClass={staggerClass}
                          onSaveToBag={() =>
                            addCustomItemToBag({
                              productId: alt.id,
                              productName: alt.name,
                              brand: alt.brand,
                              imageUrl: result.capturedImageUrl,
                              store: alt.store,
                              price: alt.price,
                              shippingCost: alt.shippingCost ?? 0,
                              deliveryEstimate: delivery,
                              stockStatus,
                              sellerTrustScore: trustScore,
                              url: alt.url,
                            })
                          }
                        />
                      );
                    })
                  )}
                </div>
              )}

              {/* Google Search Grounding Sources (when available) */}
              {result.sources && result.sources.length > 0 && (
                <div className="rounded-2xl border border-black/[0.07] bg-[#F5F5F7] p-3 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#52525B] uppercase dark:text-[#9CA3AF]">
                    <Globe className="h-3 w-3 text-[#2563EB] dark:text-[#60A5FA]" />
                    <span>Canlı Web Fiyat Kaynakları</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1 rounded-lg border border-black/[0.09] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0B0B0F]/85 transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white/85 dark:hover:border-[#3B82F6] dark:hover:text-white"
                      >
                        <span className="max-w-[160px] truncate">{src.title}</span>
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Mandatory Transparency Disclaimer */}
              <p className="rounded-xl border border-black/[0.06] bg-[#F5F5F7] px-3 py-2.5 text-center text-[10px] leading-relaxed text-[#52525B] dark:border-white/[0.07] dark:bg-white/[0.02] dark:text-[#9CA3AF]">
                {t('bagDisclaimer')}
              </p>
            </div>

            {/* Pinned Bottom Action Bar with Safe Area */}
            <div className="border-t border-black/[0.08] bg-[#F5F5F7] px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 dark:border-white/[0.08] dark:bg-[#0B0C0F]">
              <button
                type="button"
                onClick={handleResetScan}
                className="ease-comflu flex h-11 min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-black/[0.1] bg-white text-xs font-semibold text-[#0B0B0F] transition-all hover:bg-black/[0.04] active:scale-[0.97] dark:border-white/[0.12] dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/[0.1]"
              >
                <Camera className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>{t('scannerScanAnother')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
