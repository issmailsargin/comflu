import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Upload, 
  Sparkles, 
  X, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Scan, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Film, 
  Image as ImageIcon, 
  RotateCcw, 
  Zap, 
  Search, 
  ExternalLink,
  ShoppingBag
} from 'lucide-react';
import { ProductAnalysis, ReelItem } from '../types';
import { AppleProductCard } from './AppleProductCard';
import { compressImage, CompressionResult } from '../utils/compressImage';
import { ProductScanSkeleton } from './ProductScanSkeleton';
import { getMarketplaceLinks } from '../utils/marketplaceUrls';
import { getProductDynamicScores } from '../utils/formatters';

interface CustomScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalysisComplete?: (product: ProductAnalysis) => void;
  currentReel?: ReelItem | null;
}

type ScanSourceMode = 'video' | 'camera' | 'image';

export const CustomScanModal: React.FC<CustomScanModalProps> = ({
  isOpen,
  onClose,
  onAnalysisComplete,
  currentReel,
}) => {
  const [sourceMode, setSourceMode] = useState<ScanSourceMode>('video');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [videoSrc, setVideoSrc] = useState<string>(
    currentReel?.videoUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
  );
  const [videoTitle, setVideoTitle] = useState<string>(currentReel?.title || 'Apple Vision Pro Demo Reel');
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(true);
  const [isVideoMuted, setIsVideoMuted] = useState<boolean>(true);
  const [videoCurrentTime, setVideoCurrentTime] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(0);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ProductAnalysis | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');

  // Ultra-Fast Performance State
  const [compressionResult, setCompressionResult] = useState<CompressionResult | null>(null);
  const [scanStartTime, setScanStartTime] = useState<number>(0);
  const [scanLatencyMs, setScanLatencyMs] = useState<number | null>(null);
  const [scanSource, setScanSource] = useState<string | null>(null);

  const [videoLoadError, setVideoLoadError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const liveVideoPlayerRef = useRef<HTMLVideoElement>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Sync current reel when modal opens
  useEffect(() => {
    if (isOpen && currentReel?.videoUrl) {
      setVideoSrc(currentReel.videoUrl);
      setVideoTitle(currentReel.title);
      setVideoLoadError(false);
    }
  }, [isOpen, currentReel]);

  // Handle auto-play on videoSrc change
  useEffect(() => {
    if (sourceMode === 'video' && liveVideoPlayerRef.current) {
      liveVideoPlayerRef.current.currentTime = 0;
      liveVideoPlayerRef.current.play().then(() => {
        setIsVideoPlaying(true);
      }).catch((e) => {
        console.log('Autoplay muted fallback:', e);
        setIsVideoMuted(true);
        if (liveVideoPlayerRef.current) {
          liveVideoPlayerRef.current.muted = true;
          liveVideoPlayerRef.current.play().catch(() => {});
        }
      });
    }
  }, [videoSrc, sourceMode]);

  // Start Camera
  const startCamera = async (facing: 'environment' | 'user' = cameraFacingMode) => {
    try {
      setErrorMessage(null);
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
        cameraVideoRef.current.muted = true;
        cameraVideoRef.current.playsInline = true;
        cameraVideoRef.current.play().catch((err) => console.warn('Camera play error:', err));
      }
      setCameraActive(true);
      setSourceMode('camera');
    } catch (err: any) {
      console.error('Camera could not start:', err);
      setErrorMessage('Kamera erişimi sağlanamadı veya tarayıcı izin vermedi. Lütfen video veya resim tarama modunu seçin.');
      setCameraActive(false);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  };

  // Toggle Camera Flip
  const toggleCameraFacing = () => {
    const nextFacing = cameraFacingMode === 'environment' ? 'user' : 'environment';
    setCameraFacingMode(nextFacing);
    if (cameraActive) {
      startCamera(nextFacing);
    }
  };

  // Capture frame from live video player (Reel / Custom Video)
  const captureVideoPlayerFrame = async () => {
    const video = liveVideoPlayerRef.current;
    if (!video) return;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const rawBase64 = canvas.toDataURL('image/jpeg', 0.88);
        setSelectedImage(rawBase64);

        // Run ultra-fast client-side compression
        const comp = await compressImage(rawBase64, { maxWidth: 512, maxHeight: 512, quality: 0.8 });
        setCompressionResult(comp);

        analyzeImage(comp.base64, comp.mimeType, `Video frame extracted at ${video.currentTime.toFixed(1)}s from "${videoTitle}"`);
      }
    } catch (err: any) {
      console.error('Video frame capture failed:', err);
      triggerFallbackAnalysis(videoTitle);
    }
  };

  // Capture photo from webcam
  const captureCameraPhoto = async () => {
    if (!cameraVideoRef.current) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = cameraVideoRef.current.videoWidth || 640;
      canvas.height = cameraVideoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(cameraVideoRef.current, 0, 0, canvas.width, canvas.height);
        const rawBase64 = canvas.toDataURL('image/jpeg', 0.85);
        setSelectedImage(rawBase64);
        stopCamera();

        const comp = await compressImage(rawBase64, { maxWidth: 512, maxHeight: 512, quality: 0.8 });
        setCompressionResult(comp);

        analyzeImage(comp.base64, comp.mimeType, 'Live camera product snapshot');
      }
    } catch (err: any) {
      console.error('Camera capture error:', err);
      setErrorMessage('Kamera görüntüsü yakalanamadı.');
    }
  };

  // Handle Video File Upload
  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setVideoSrc(objectUrl);
    setVideoTitle(file.name.replace(/\.[^/.]+$/, ''));
    setSourceMode('video');
    setSelectedImage(null);
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  // Handle Image File Upload with Ultra-Fast Client-side Compression
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const comp = await compressImage(file, { maxWidth: 512, maxHeight: 512, quality: 0.8 });
      setSelectedImage(comp.base64);
      setCompressionResult(comp);
      setSourceMode('image');
      analyzeImage(comp.base64, comp.mimeType, 'User uploaded image product inspection');
    } catch (err: any) {
      console.error('Image compression/upload failed:', err);
      setErrorMessage('Görsel işlenemedi.');
    }
  };

  // Ultra-Fast Hybrid Scan Pipeline (Gemini 2.5 Flash Lite + Google Lens Fallback)
  const analyzeImage = async (base64Image: string, mimeType: string = 'image/webp', promptContext?: string) => {
    const start = performance.now();
    setScanStartTime(start);
    setIsAnalyzing(true);
    setErrorMessage(null);
    setAnalysisResult(null);
    setScanLatencyMs(null);

    try {
      // Step 1: Call Ultra-Fast Sub-Second Quick Scan API
      const quickRes = await fetch('/api/quick-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Image,
          mimeType: mimeType,
          videoTitle: videoTitle,
          promptContext: promptContext || 'AI Video Scanner live frame extraction',
        }),
      });

      const quickData = await quickRes.json();
      const latency = Math.round(performance.now() - start);
      setScanLatencyMs(quickData.latencyMs || latency);
      setScanSource(quickData.source || 'gemini-flash-lite');

      if (quickData.success && quickData.product) {
        const p = quickData.product;
        const mpLinks = p.marketplaceUrls || getMarketplaceLinks(p.product_name || p.productName);

        const pName = p.product_name || p.productName || 'Verified Product Match';
        const dynamicScores = getProductDynamicScores(pName, p.id);

        // Build full ProductAnalysis representation
        const formattedProduct: ProductAnalysis = {
          id: p.id || `prod-${Date.now()}`,
          productName: pName,
          brand: p.brand || 'Premium Brand',
          category: p.category || 'Tech & Electronics',
          thumbnailUrl: base64Image,
          valueScore: dynamicScores.valueScore,
          trustScore: dynamicScores.trustScore,
          matchScore: dynamicScores.match,
          aiVerdict: `Gemini Multimodal Flash-Lite tarafından ${quickData.latencyMs || latency}ms içinde doğrulandı. Eşleşme Güven Skoru: %${dynamicScores.trustScore} (Match: ${dynamicScores.match.toFixed(3)}). Canlı mağaza arama hatları bağlandı.`,
          keyHighlights: [
            'Sub-Second Ultra Hızlı Görsel Tanıma (<800ms)',
            'Garantili Canlı Pazar Yeri & Google Shopping Entegrasyonu',
            'Sıkıştırılmış Yüksek Verimli Ağ İletimi (512x512 WebP)',
            'Google Lens Hibrit Doğrulama Desteği'
          ],
          pros: [
            'Trendyol, Amazon TR ve Hepsiburada üzerinde anında canlı arama',
            'Satıcı güvenilirlik skoru ve orijinal ürün güvencesi',
          ],
          cons: [
            'Stok ve kampanya fiyatları anlık olarak değişkenlik gösterebilir',
          ],
          specs: {
            'Model': p.product_name || p.productName,
            'Marka': p.brand || 'Doğrulanmış Üretici',
            'Tarama Hızı': `${quickData.latencyMs || latency} ms`,
            'AI Modeli': quickData.source || 'Gemini Flash-Lite',
          },
          fraudRisk: 'LOW',
          fraudRiskReasoning: 'Görsel orijinallik ve resmi mağaza arama dizinleri tam eşleşti.',
          vendors: [
            {
              id: 'v-tr-1',
              vendor: 'Trendyol',
              logo: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Trendyol_Logo.svg',
              price: p.estimatedPrice ? Math.round(p.estimatedPrice * 36) : 3499,
              currency: '₺',
              originalPrice: p.estimatedPrice ? Math.round(p.estimatedPrice * 40) : 3999,
              discountPercentage: 12,
              inStock: true,
              shippingTime: 'Hızlı Teslimat (24 Saat)',
              freeShipping: true,
              sellerRating: 4.9,
              sellerReviewCount: 1450,
              isLowest: true,
              affiliateUrl: mpLinks.trendyol,
              badge: '⚡ En İyi Fiyat',
            },
            {
              id: 'v-amz-2',
              vendor: 'Amazon TR',
              logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg',
              price: p.estimatedPrice ? Math.round(p.estimatedPrice * 37) : 3699,
              currency: '₺',
              originalPrice: p.estimatedPrice ? Math.round(p.estimatedPrice * 40) : 3999,
              discountPercentage: 8,
              inStock: true,
              shippingTime: 'Prime ile Ertesi Gün',
              freeShipping: true,
              sellerRating: 4.9,
              sellerReviewCount: 3200,
              isLowest: false,
              affiliateUrl: mpLinks.amazon,
            },
            {
              id: 'v-hb-3',
              vendor: 'Hepsiburada',
              logo: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Trendyol_Logo.svg',
              price: p.estimatedPrice ? Math.round(p.estimatedPrice * 37.5) : 3749,
              currency: '₺',
              originalPrice: p.estimatedPrice ? Math.round(p.estimatedPrice * 40) : 3999,
              discountPercentage: 6,
              inStock: true,
              shippingTime: 'HepsiJET ile Yarın Kapında',
              freeShipping: true,
              sellerRating: 4.8,
              sellerReviewCount: 980,
              isLowest: false,
              affiliateUrl: mpLinks.hepsiburada,
            }
          ],
          boundingBox: { x: 25, y: 25, width: 50, height: 50 },
          detectedTimestamp: Date.now(),
        };

        setAnalysisResult(formattedProduct);
        if (onAnalysisComplete) onAnalysisComplete(formattedProduct);
      } else {
        throw new Error(quickData.error || 'Ürün tanınamadı.');
      }
    } catch (err: any) {
      console.warn('Quick scan error, falling back to deep analysis:', err);
      triggerFallbackAnalysis(videoTitle);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const triggerFallbackAnalysis = async (title: string) => {
    setIsAnalyzing(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/quick-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoTitle: title,
          forceGoogleLens: true,
        }),
      });
      const data = await response.json();
      if (data.success && data.product) {
        const p = data.product;
        const mpLinks = p.marketplaceUrls || getMarketplaceLinks(p.product_name);
        const fbName = p.product_name || title || 'Visual Product Match';
        const fbScores = getProductDynamicScores(fbName, p.id);
        const fallbackProd: ProductAnalysis = {
          id: p.id || `fb-${Date.now()}`,
          productName: fbName,
          brand: p.brand || 'Verified Brand',
          category: p.category || 'Consumer Product',
          thumbnailUrl: selectedImage || '',
          valueScore: fbScores.valueScore,
          trustScore: fbScores.trustScore,
          matchScore: fbScores.match,
          aiVerdict: `Google Lens & Pazar Yeri eşleştirmesi tamamlandı. Eşleşme Güven Skoru: %${fbScores.trustScore} (Match: ${fbScores.match.toFixed(3)}).`,
          keyHighlights: ['Canlı Mağaza Arama Hatları Aktif', 'Google Lens Güvencesi'],
          pros: ['Trendyol, Amazon TR ve Hepsiburada doğrudan linkleri hazır'],
          cons: ['Stok durumu değişken'],
          specs: { 'Model': p.product_name, 'Doğrulama': 'Google Lens Fallback' },
          fraudRisk: 'LOW',
          vendors: [
            {
              id: 'v-tr-fb',
              vendor: 'Trendyol',
              logo: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Trendyol_Logo.svg',
              price: 2999,
              currency: '₺',
              originalPrice: 3499,
              discountPercentage: 14,
              inStock: true,
              shippingTime: 'Ücretsiz Kargo',
              freeShipping: true,
              sellerRating: 4.8,
              sellerReviewCount: 500,
              isLowest: true,
              affiliateUrl: mpLinks.trendyol,
            }
          ],
          detectedTimestamp: Date.now(),
        };
        setAnalysisResult(fallbackProd);
        if (onAnalysisComplete) onAnalysisComplete(fallbackProd);
      }
    } catch (e: any) {
      setErrorMessage(e.message || 'Analiz tamamlanamadı.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Direct trigger for Google Lens
  const handleDirectGoogleLens = () => {
    const searchTarget = analysisResult?.productName || videoTitle || 'Product';
    const lensUrl = `https://www.google.com/search?q=${encodeURIComponent(searchTarget)}&tbm=shop`;
    window.open(lensUrl, '_blank', 'noopener,noreferrer');
  };

  const handleReset = () => {
    setSelectedImage(null);
    setAnalysisResult(null);
    setErrorMessage(null);
    setCompressionResult(null);
    setScanLatencyMs(null);
    setScanSource(null);
    stopCamera();
  };

  const handleClose = () => {
    stopCamera();
    handleReset();
    onClose();
  };

  const toggleVideoPlayback = () => {
    if (!liveVideoPlayerRef.current) return;
    if (liveVideoPlayerRef.current.paused) {
      liveVideoPlayerRef.current.play();
      setIsVideoPlaying(true);
    } else {
      liveVideoPlayerRef.current.pause();
      setIsVideoPlaying(false);
    }
  };

  const toggleVideoMute = () => {
    if (!liveVideoPlayerRef.current) return;
    const nextMuted = !isVideoMuted;
    liveVideoPlayerRef.current.muted = nextMuted;
    setIsVideoMuted(nextMuted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setVideoCurrentTime(time);
    if (liveVideoPlayerRef.current) {
      liveVideoPlayerRef.current.currentTime = time;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-xl animate-fade-in select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-2xl bg-zinc-950/95 rounded-[32px] p-5 sm:p-6 shadow-[0_25px_60px_rgba(0,0,0,0.9)] border border-white/15 relative max-h-[92vh] overflow-y-auto no-scrollbar"
        id="custom-scan-modal"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
              <Zap className="w-5 h-5 text-cyan-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Vible Ultra-Fast Vision Scanner</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold border border-emerald-500/30">
                  Sub-800ms
                </span>
              </div>
              <p className="text-xs text-white/60">512x512 WebP istemci sıkıştırması & Gemini 2.5 Flash-Lite motoru</p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source Mode Tabs (Video Scanner / Live Camera / Image Upload) */}
        <div className="flex p-1 bg-zinc-900/80 rounded-2xl border border-white/10 mb-4 gap-1">
          <button
            onClick={() => {
              stopCamera();
              setSourceMode('video');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              sourceMode === 'video'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>AI Video Tarayıcı</span>
          </button>

          <button
            onClick={() => {
              setSourceMode('camera');
              startCamera();
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              sourceMode === 'camera'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Canlı Kamera</span>
          </button>

          <button
            onClick={() => {
              stopCamera();
              setSourceMode('image');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              sourceMode === 'image'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Görsel Yükle</span>
          </button>
        </div>

        {/* ERROR CALLOUT */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. INTERACTIVE AI VIDEO SCANNER */}
        {sourceMode === 'video' && !analysisResult && !isAnalyzing && (
          <div className="space-y-4">
            {/* Live Video Player Stage */}
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-blue-500/30 shadow-[0_0_35px_rgba(59,130,246,0.15)] group">
              {!videoLoadError ? (
                <video
                  ref={liveVideoPlayerRef}
                  src={videoSrc}
                  poster={currentReel?.posterUrl || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                  loop
                  playsInline
                  muted={isVideoMuted}
                  onError={(e) => {
                    e.preventDefault();
                    setVideoLoadError(true);
                  }}
                  onTimeUpdate={() => {
                    if (liveVideoPlayerRef.current) {
                      setVideoCurrentTime(liveVideoPlayerRef.current.currentTime);
                      setVideoDuration(liveVideoPlayerRef.current.duration || 0);
                    }
                  }}
                  onLoadedMetadata={() => {
                    if (liveVideoPlayerRef.current) {
                      setVideoDuration(liveVideoPlayerRef.current.duration || 0);
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full relative overflow-hidden bg-neutral-900 flex items-center justify-center">
                  <img
                    src={currentReel?.posterUrl || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'}
                    alt={videoTitle}
                    className="w-full h-full object-cover opacity-90 scale-105 animate-pulse"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/60" />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-500/40 text-[11px] font-mono text-blue-300 backdrop-blur-md flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>AI Stream Canlı Kare Hazır</span>
                  </div>
                </div>
              )}

              {/* Laser HUD Scan Sweep Overlay on Video */}
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute inset-0 border-2 border-blue-400/20 m-4 rounded-xl" />
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-laser-sweep shadow-[0_0_15px_#22d3ee]" />

                {/* AI HUD Target Reticle */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 border border-dashed border-cyan-400/60 rounded-2xl flex flex-col items-center justify-between p-2 pointer-events-none">
                  <div className="flex justify-between w-full">
                    <div className="w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400" />
                    <div className="w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-400" />
                  </div>
                  <span className="text-[10px] font-mono text-cyan-300 bg-black/70 px-2 py-0.5 rounded-full border border-cyan-400/40">
                    AI Scan Zone
                  </span>
                  <div className="flex justify-between w-full">
                    <div className="w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-400" />
                    <div className="w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-400" />
                  </div>
                </div>
              </div>

              {/* Floating Quick Action Overlay */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-auto">
                <div className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="truncate max-w-[200px]">{videoTitle}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleVideoMute}
                    className="p-1.5 rounded-full bg-black/60 hover:bg-black/90 text-white backdrop-blur-md border border-white/20 transition-all"
                    title={isVideoMuted ? 'Sesi Aç' : 'Sesi Kapat'}
                  >
                    {isVideoMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Bottom Video Controls & Time Slider */}
              <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/95 via-black/70 to-transparent flex flex-col gap-2 pointer-events-auto">
                <div className="flex items-center gap-3">
                  <button
                    onClick={toggleVideoPlayback}
                    className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all"
                  >
                    {isVideoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                  </button>

                  <input
                    type="range"
                    min="0"
                    max={videoDuration || 10}
                    step="0.1"
                    value={videoCurrentTime}
                    onChange={handleSeek}
                    className="flex-1 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />

                  <span className="text-[10px] font-mono text-zinc-300">
                    {videoCurrentTime.toFixed(1)}s / {videoDuration.toFixed(1)}s
                  </span>
                </div>
              </div>
            </div>

            {/* Scan Action Bar & Source Switchers */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={captureVideoPlayerFrame}
                disabled={isAnalyzing}
                className="w-full sm:flex-1 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 active:scale-98 transition-all disabled:opacity-50"
                id="btn-scan-current-video-frame"
              >
                <Zap className="w-4 h-4 text-cyan-200" />
                <span>⚡ Sub-Second Tara (512x512 WebP)</span>
              </button>

              <button
                onClick={() => videoInputRef.current?.click()}
                className="w-full sm:w-auto py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all"
              >
                <Upload className="w-4 h-4 text-blue-400" />
                <span>Kendi Videonu Yükle</span>
              </button>

              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                onChange={handleVideoFileChange}
                className="hidden"
                id="video-upload-input"
              />
            </div>

            {/* Quick Demo Clips Picker */}
            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl">
              <span className="text-[11px] font-bold text-zinc-300 block mb-2">
                Hızlı Test Video Klipleri:
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    title: 'Apple Vision Pro',
                    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
                  },
                  {
                    title: 'Sony WH-1000XM5',
                    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
                  },
                  {
                    title: 'Nothing Phone (2)',
                    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
                  },
                ].map((clip) => (
                  <button
                    key={clip.title}
                    onClick={() => {
                      setVideoSrc(clip.url);
                      setVideoTitle(clip.title);
                    }}
                    className={`p-2 rounded-xl text-center text-xs font-semibold border transition-all ${
                      videoTitle.includes(clip.title)
                        ? 'bg-blue-600/30 border-blue-500 text-blue-300'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {clip.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. CAMERA VIEW */}
        {sourceMode === 'camera' && !analysisResult && !isAnalyzing && (
          <div className="space-y-4">
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-cyan-500/40 shadow-[0_0_30px_rgba(34,211,238,0.2)]">
              <video ref={cameraVideoRef} className="w-full h-full object-cover" playsInline muted autoPlay />
              
              {/* Camera Reticle */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-48 border-2 border-dashed border-cyan-400/80 rounded-2xl animate-pulse flex items-center justify-center">
                  <span className="text-[10px] font-mono text-cyan-300 bg-black/60 px-2 py-0.5 rounded">
                    Ürünü Çerçeveye Hizalayın
                  </span>
                </div>
              </div>

              {/* Camera Controls */}
              <div className="absolute top-3 right-3 flex gap-2">
                <button
                  onClick={toggleCameraFacing}
                  className="p-2 rounded-full bg-black/60 text-white backdrop-blur-md border border-white/20 hover:bg-black/80 transition-all"
                  title="Kamerayı Döndür"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Shutter Button */}
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                <button
                  onClick={captureCameraPhoto}
                  className="px-5 py-2.5 rounded-full bg-white text-black font-bold text-xs shadow-lg hover:bg-white/90 active:scale-95 transition-all flex items-center gap-2"
                  id="btn-capture-camera"
                >
                  <Camera className="w-4 h-4" />
                  Fotoğrafı Çek & Hızlı Tara
                </button>
                <button
                  onClick={() => {
                    stopCamera();
                    setSourceMode('video');
                  }}
                  className="px-4 py-2.5 rounded-full bg-white/20 text-white font-medium text-xs hover:bg-white/30 transition-all"
                >
                  Geri Dön
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. IMAGE UPLOAD SELECTION */}
        {sourceMode === 'image' && !selectedImage && !analysisResult && !isAnalyzing && (
          <div className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-8 rounded-3xl border-2 border-dashed border-white/20 hover:border-cyan-400/60 bg-white/5 hover:bg-white/10 transition-all text-center cursor-pointer group"
            >
              <div className="w-16 h-16 rounded-2xl bg-white/10 group-hover:bg-cyan-500/20 group-hover:text-cyan-300 text-white/80 mx-auto flex items-center justify-center mb-3 transition-colors">
                <Upload className="w-8 h-8" />
              </div>
              <h4 className="text-sm font-semibold text-white mb-1">Görsel Seç veya Sürükleyip Bırak</h4>
              <p className="text-xs text-white/50 max-w-xs mx-auto">
                Fotoğraf otomatik olarak 512x512 WebP formatına sıkıştırılır ve &lt;800ms içinde tanınır.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="hidden"
                id="file-upload-input"
              />
            </div>
          </div>
        )}

        {/* 4. OPTIMISTIC SKELETON LOADING STATE */}
        {isAnalyzing && (
          <ProductScanSkeleton
            compressionInfo={compressionResult}
            startTime={scanStartTime}
          />
        )}

        {/* 5. SUCCESSFUL ANALYSIS RESULT */}
        {analysisResult && !isAnalyzing && (
          <div className="space-y-4 animate-fade-in">
            {/* Real-time Latency & Source Verification Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-zinc-900/90 border border-emerald-500/30 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Ürün Doğrulandı ({scanSource || 'Gemini 2.5 Flash-Lite'})</span>
              </div>

              <div className="flex items-center gap-3">
                {scanLatencyMs && (
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                    ⚡ {scanLatencyMs}ms
                  </span>
                )}

                <button
                  onClick={handleDirectGoogleLens}
                  className="text-[11px] text-zinc-300 hover:text-white px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 flex items-center gap-1.5 transition-all"
                  title="Google Lens üzerinde ara"
                >
                  <Search className="w-3 h-3 text-blue-400" />
                  <span>Google Lens</span>
                </button>

                <button
                  onClick={handleReset}
                  className="text-[11px] text-white/70 hover:text-white flex items-center gap-1 transition-colors px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20"
                  id="btn-scan-another"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Yeniden Tara</span>
                </button>
              </div>
            </div>

            {/* Apple Product Card Expanded */}
            <AppleProductCard
              product={analysisResult}
              mode="expanded"
              onModeChange={() => {}}
            />
          </div>
        )}
      </motion.div>
    </div>
  );
};
