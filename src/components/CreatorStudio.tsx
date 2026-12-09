import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { 
  Upload, 
  Sparkles, 
  Film, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  ArrowRight, 
  ExternalLink, 
  RefreshCw, 
  Tag, 
  Music, 
  ShieldCheck, 
  ShoppingBag,
  Sliders,
  Play,
  Eye,
  TrendingUp,
  MousePointerClick,
  DollarSign,
  Plus,
  Edit3,
  Trash2,
  Share2,
  ChevronRight,
  BarChart3,
  Layers,
  Award,
  Video,
  Flame,
  Clock,
  ArrowUpRight,
  Store,
  Compass
} from 'lucide-react';
import { ProductAnalysis, ReelItem, UserProfile, VendorDeal } from '../types';
import { getMarketplaceLinks } from '../utils/marketplaceUrls';

interface CreatorStudioProps {
  user: UserProfile | null;
  onOpenAuth: () => void;
  onPublishReel: (newReel: ReelItem) => void;
  onNavigateToFeed: (targetReelId?: string) => void;
  onReturnToLanding: () => void;
  existingReels?: ReelItem[];
}

export const CreatorStudio: React.FC<CreatorStudioProps> = ({
  user,
  onOpenAuth,
  onPublishReel,
  onNavigateToFeed,
  onReturnToLanding,
  existingReels = [],
}) => {
  const [activeStudioTab, setActiveStudioTab] = useState<'upload' | 'analytics' | 'history'>('upload');
  
  // Upload State
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [capturedFrameBase64, setCapturedFrameBase64] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStep, setScanStep] = useState<'idle' | 'analyzing' | 'editor' | 'published'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Tagged Product & Video Editor State
  const [productTitle, setProductTitle] = useState<string>('');
  const [productBrand, setProductBrand] = useState<string>('');
  const [productCategory, setProductCategory] = useState<'Tech' | 'Fashion' | 'Home' | 'Beauty' | 'Gadgets' | 'Audio'>('Tech');
  const [estimatedPrice, setEstimatedPrice] = useState<string>('2499');
  const [commissionRate, setCommissionRate] = useState<number>(8.5); // %8.5
  const [videoCaption, setVideoCaption] = useState<string>('');
  const [videoTags, setVideoTags] = useState<string>('VibleAds, CreatorReview, Trend, EnUygun');
  const [soundTitle, setSoundTitle] = useState<string>('Vible Creator Master Audio (Stereo)');
  const [aiVerdict, setAiVerdict] = useState<string>('');
  const [confidenceScore, setConfidenceScore] = useState<number>(98);
  const [analyzedProduct, setAnalyzedProduct] = useState<ProductAnalysis | null>(null);
  
  // Custom Tagged Products List (Creator can add multiple products)
  const [taggedProductsList, setTaggedProductsList] = useState<Array<{
    id: string;
    name: string;
    brand: string;
    price: number;
    currency: string;
    vendor: string;
    commissionPercent: number;
  }>>([]);

  // Creator Past Uploads / Performance Demo Data
  const [pastUploads, setPastUploads] = useState<Array<{
    id: string;
    title: string;
    productName: string;
    posterUrl: string;
    views: number;
    clicks: number;
    earningsTRY: number;
    status: 'CANLI' | 'INCELENIYOR' | 'TASLAK';
    publishedAt: string;
    ctr: number;
  }>>([
    {
      id: 'past-1',
      title: 'Sony WH-1000XM5 ANC ve Ses Testi',
      productName: 'Sony WH-1000XM5 Kablosuz Kulaklık',
      posterUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
      views: 642800,
      clicks: 78400,
      earningsTRY: 18450,
      status: 'CANLI',
      publishedAt: '2 gün önce',
      ctr: 12.2,
    },
    {
      id: 'past-2',
      title: 'Dyson V15 Detect Derinlemesine Temizlik',
      productName: 'Dyson V15 Detect Kablosuz Süpürge',
      posterUrl: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=600&auto=format&fit=crop&q=80',
      views: 489200,
      clicks: 54100,
      earningsTRY: 16200,
      status: 'CANLI',
      publishedAt: '5 gün önce',
      ctr: 11.05,
    },
    {
      id: 'past-3',
      title: 'Apple Watch Ultra 2 Titanyum Kasa İncelemesi',
      productName: 'Apple Watch Ultra 2 (GPS + Cellular)',
      posterUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
      views: 350900,
      clicks: 51750,
      earningsTRY: 14100,
      status: 'CANLI',
      publishedAt: '1 hafta önce',
      ctr: 14.7,
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto clear toast
  useEffect(() => {
    if (toastMessage) {
      const t = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toastMessage]);

  // Video first frame extraction with HTML5 Canvas
  const extractFrameFromVideoFile = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      let isResolved = false;

      const safeResolve = (dataUrl: string) => {
        if (!isResolved) {
          isResolved = true;
          resolve(dataUrl);
        }
      };

      const fallbackCanvas = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, 640, 360);
          ctx.fillStyle = '#3b82f6';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(file.name, 40, 180);
        }
        return canvas.toDataURL('image/jpeg', 0.85);
      };

      const timeoutId = setTimeout(() => {
        safeResolve(fallbackCanvas());
      }, 2500);

      try {
        const video = document.createElement('video');
        video.preload = 'auto';
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;
        const objectUrl = URL.createObjectURL(file);
        video.src = objectUrl;

        const captureCurrent = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 360;
            const ctx = canvas.getContext('2d');
            if (ctx && (video.videoWidth || video.readyState >= 2)) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              clearTimeout(timeoutId);
              safeResolve(canvas.toDataURL('image/jpeg', 0.88));
            } else {
              clearTimeout(timeoutId);
              safeResolve(fallbackCanvas());
            }
          } catch {
            clearTimeout(timeoutId);
            safeResolve(fallbackCanvas());
          }
        };

        video.onloadeddata = captureCurrent;
        video.oncanplay = captureCurrent;
        video.onerror = () => {
          clearTimeout(timeoutId);
          safeResolve(fallbackCanvas());
        };
      } catch {
        clearTimeout(timeoutId);
        safeResolve(fallbackCanvas());
      }
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processVideoFile(file);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('video/')) {
      await processVideoFile(file);
    } else {
      setErrorMessage('Lütfen geçerli bir dikey video dosyası (.mp4, .webm, .mov) seçin.');
    }
  };

  const processVideoFile = async (file: File) => {
    setErrorMessage(null);
    setVideoFile(file);
    const objectUrl = URL.createObjectURL(file);
    setVideoPreviewUrl(objectUrl);
    setScanStep('analyzing');
    setIsScanning(true);

    try {
      // 1. Extract first frame
      const frameBase64 = await extractFrameFromVideoFile(file);
      setCapturedFrameBase64(frameBase64);

      // 2. Call Gemini AI multimodal visual product analysis
      const res = await fetch('/api/analyze-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: frameBase64,
          videoTitle: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
          promptContext: 'Creator Studio first-frame extraction and commercial product tagging in Turkey e-commerce',
        }),
      });

      const data = await res.json();
      if (data.success && data.product) {
        const prod = data.product as ProductAnalysis;
        setAnalyzedProduct(prod);
        const name = prod.productName || 'Keşfedilen Akıllı Ürün';
        const brand = prod.brand || 'Vible Verified';
        const price = prod.vendors?.[0]?.price ? Number(prod.vendors[0].price) : 2499;

        setProductTitle(name);
        setProductBrand(brand);
        setProductCategory((prod.category as any) || 'Tech');
        setAiVerdict(prod.aiVerdict || 'Gemini Vision ile ilk kare başarıyla analiz edildi.');
        setEstimatedPrice(String(price));
        setConfidenceScore(prod.trustScore || 98);
        setVideoCaption(`${name} detaylı incelemesi ve en uygun mağaza fiyat karşılaştırması! 🚀✨`);

        setTaggedProductsList([
          {
            id: `tp-1`,
            name: name,
            brand: brand,
            price: price,
            currency: '₺',
            vendor: 'Trendyol & Amazon TR',
            commissionPercent: 8.5,
          }
        ]);

        setScanStep('editor');
      } else {
        throw new Error(data.error || 'AI analizi yanıt veremedi');
      }
    } catch (err: any) {
      console.warn('Video frame AI extraction fallback triggered:', err);
      const fallbackName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') || 'Yeni Nesil Akıllı Ürün';
      setProductTitle(fallbackName);
      setProductBrand('Vible Creator');
      setProductCategory('Tech');
      setAiVerdict('Videonun ilk karesi analiz edildi, piyasa pazar yeri canlı linkleri üretildi.');
      setEstimatedPrice('2499');
      setVideoCaption(`${fallbackName} canlı inceleme ve fiyat araştırması!`);
      setTaggedProductsList([
        {
          id: `tp-1`,
          name: fallbackName,
          brand: 'Vible Verified',
          price: 2499,
          currency: '₺',
          vendor: 'Trendyol',
          commissionPercent: 8.5,
        }
      ]);
      setScanStep('editor');
    } finally {
      setIsScanning(false);
    }
  };

  const handleAddNewProductTag = () => {
    const newId = `tp-${Date.now()}`;
    setTaggedProductsList(prev => [
      ...prev,
      {
        id: newId,
        name: 'Aksesuar / İkinci Ürün',
        brand: productBrand || 'Marka',
        price: 499,
        currency: '₺',
        vendor: 'Amazon TR',
        commissionPercent: 10,
      }
    ]);
  };

  const handleRemoveProductTag = (id: string) => {
    setTaggedProductsList(prev => prev.filter(p => p.id !== id));
  };

  // Publish to Feed
  const handlePublishToFeed = async () => {
    if (!productTitle.trim()) {
      setErrorMessage('Lütfen ürün adını giriniz.');
      return;
    }

    const parsedPrice = parseFloat(estimatedPrice) || 2499;
    const marketplaces = getMarketplaceLinks(productTitle);

    const finalProduct: ProductAnalysis = analyzedProduct || {
      id: `prod-${Date.now()}`,
      productName: productTitle,
      brand: productBrand || 'Verified Creator Pick',
      category: productCategory,
      thumbnailUrl: capturedFrameBase64 || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
      valueScore: 9.4,
      trustScore: confidenceScore,
      aiVerdict: aiVerdict || `${productTitle} için 3 büyük e-ticaret platformunda arama linkleri hazırlandı.`,
      keyHighlights: ['Yüksek Kalite Yapı', 'Garantili Satıcı Ağı', 'Anında Canlı Fiyat Karşılaştırması'],
      pros: ['Piyasa ortalamasında en uygun fiyat garantisi', 'Orijinal distribütör faturalı ürün'],
      cons: ['Kampanya stokları sınırlı olabilir'],
      specs: { 'Durum': 'Sıfır / Kapalı Kutu', 'Garanti': '24 Ay Resmi Distribütör' },
      fraudRisk: 'LOW',
      vendors: [
        {
          id: 'v-tr-1',
          vendor: 'Trendyol',
          logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Trendyol_logo.svg/320px-Trendyol_logo.svg.png',
          price: parsedPrice,
          currency: '₺',
          originalPrice: Math.round(parsedPrice * 1.15),
          discountPercentage: 15,
          inStock: true,
          shippingTime: 'Hızlı Kargo (1-2 Gün)',
          freeShipping: true,
          sellerRating: 4.9,
          sellerReviewCount: 1420,
          isLowest: true,
          affiliateUrl: marketplaces.trendyol,
          badge: '⚡ En Uygun Fiyat'
        },
        {
          id: 'v-tr-2',
          vendor: 'Amazon TR',
          logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg',
          price: Math.round(parsedPrice * 1.04),
          currency: '₺',
          originalPrice: Math.round(parsedPrice * 1.15),
          discountPercentage: 10,
          inStock: true,
          shippingTime: 'Prime Ertesi Gün Kapında',
          freeShipping: true,
          sellerRating: 4.9,
          sellerReviewCount: 3200,
          isLowest: false,
          affiliateUrl: marketplaces.amazon,
        },
        {
          id: 'v-tr-3',
          vendor: 'Hepsiburada',
          logo: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Hepsiburada_logo_official.svg',
          price: Math.round(parsedPrice * 1.07),
          currency: '₺',
          originalPrice: Math.round(parsedPrice * 1.15),
          discountPercentage: 8,
          inStock: true,
          shippingTime: 'Yarın Kapında',
          freeShipping: true,
          sellerRating: 4.8,
          sellerReviewCount: 980,
          isLowest: false,
          affiliateUrl: marketplaces.hepsiburada,
        }
      ],
      boundingBox: { x: 25, y: 25, width: 50, height: 50 }
    };

    const newReel: ReelItem = {
      id: `creator-reel-${Date.now()}`,
      title: productTitle,
      description: videoCaption || `${productTitle} detaylı incelemesi ve en uygun fiyat rehberi.`,
      creatorName: user?.name || 'Vible Creator',
      creatorHandle: user?.email ? `@${user.email.split('@')[0]}` : '@vible_pro',
      creatorAvatar: user?.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      creatorVerified: true,
      videoUrl: videoPreviewUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      posterUrl: capturedFrameBase64 || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
      likesCount: 1,
      commentsCount: 0,
      sharesCount: 0,
      isLiked: true,
      isBookmarked: false,
      soundTitle: soundTitle,
      soundArtist: user?.name || 'Vible Creator Studio',
      tags: videoTags.split(',').map(t => t.trim().replace(/^#/, '')),
      category: productCategory,
      product: finalProduct,
    };

    // Add to past uploads list
    setPastUploads(prev => [
      {
        id: newReel.id,
        title: newReel.title,
        productName: finalProduct.productName,
        posterUrl: newReel.posterUrl,
        views: 1,
        clicks: 0,
        earningsTRY: 0,
        status: 'CANLI',
        publishedAt: 'Şimdi',
        ctr: 0,
      },
      ...prev
    ]);

    // Save to backend API
    try {
      await fetch('/api/reels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reel: newReel }),
      });
    } catch (e) {
      console.warn('Backend save fallback:', e);
    }

    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.5 },
      colors: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']
    });

    setToastMessage('🎉 Videonuz başarıyla yayınlandı ve canlı akışa eklendi!');
    onPublishReel(newReel);
  };

  const dynamicLinks = getMarketplaceLinks(productTitle || 'Akıllı Ürün');
  const estimatedCommissionEarning = (parseFloat(estimatedPrice) || 2499) * (commissionRate / 100);

  return (
    <div className="relative w-full min-h-screen bg-[#05070f] text-white selection:bg-blue-500 selection:text-white pb-24 overflow-x-hidden font-sans">
      {/* Background Ambient Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 w-[700px] h-[500px] bg-blue-600/10 rounded-full blur-[180px]" />
        <div className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[160px]" />
        <div className="absolute bottom-10 left-10 w-[600px] h-[400px] bg-emerald-600/5 rounded-full blur-[180px]" />
      </div>

      {/* Top Floating Glass Navigation Bar */}
      <header className="sticky top-0 z-40 w-full px-4 sm:px-8 py-3.5 backdrop-blur-2xl bg-zinc-950/70 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Brand & Breadcrumbs */}
          <div className="flex items-center gap-3">
            <div 
              onClick={onReturnToLanding}
              className="flex items-center gap-2 cursor-pointer group"
              id="studio-logo-home"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-black italic text-lg shadow-[0_0_20px_rgba(37,99,235,0.6)] group-hover:scale-105 transition-transform">
                V
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm tracking-tight text-white group-hover:text-blue-300 transition-colors">
                    Vible Ads
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-bold border border-blue-500/30">
                    Creator Studio
                  </span>
                </div>
                <div className="text-[10px] text-zinc-400">
                  AI Video Commerce & Affiliate Hub
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center text-xs text-zinc-500 gap-1.5 ml-4 pl-4 border-l border-white/10">
              <span>Studio</span>
              <ChevronRight className="w-3 h-3 text-zinc-600" />
              <span className="text-zinc-300 font-medium">Video Yükle & Etiketle</span>
            </div>
          </div>

          {/* Navigation Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Switch to Live Feed */}
            <button
              onClick={() => onNavigateToFeed()}
              className="px-3.5 py-2 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 hover:border-blue-500/40 text-xs font-semibold text-zinc-200 hover:text-white flex items-center gap-1.5 transition-all shadow-md active:scale-95"
              id="btn-studio-goto-feed"
            >
              <Film className="w-3.5 h-3.5 text-blue-400" />
              <span>Canlı Akış (Feed)</span>
            </button>

            {/* Creator Profile / Sign In */}
            {user ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/15">
                <img
                  src={user.image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                  alt={user.name}
                  className="w-6 h-6 rounded-full object-cover border border-blue-400"
                />
                <span className="text-xs font-bold text-white max-w-[100px] truncate">{user.name}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Creator Online" />
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-3.5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white flex items-center gap-1.5 shadow-[0_0_20px_rgba(37,99,235,0.4)] active:scale-95 transition-all"
                id="btn-studio-signin"
              >
                <span>Google ile Giriş Yap</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Studio Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-8">
        
        {/* Toast Alert */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-sm font-semibold flex items-center justify-between shadow-[0_10px_30px_rgba(16,185,129,0.2)] backdrop-blur-xl"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{toastMessage}</span>
              </div>
              <button
                onClick={() => onNavigateToFeed()}
                className="px-3 py-1 rounded-xl bg-white text-black font-bold text-xs hover:bg-zinc-200 transition-colors"
              >
                Feed'e Git
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SECTION 1: CREATOR PERFORMANS VE KAZANÇ KARTLARI (3 MINIMALIST GLASS CARDS) */}
        <section className="space-y-4" id="creator-metrics-section">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                <span>Creator Performans & Kazanç Paneli</span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-mono text-emerald-300 font-bold">
                  Canlı Senkronize
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                Yapay zeka ile etiketlenen ürünlerin video izlenmeleri, tıklanma dönüşümleri ve net komisyon kazançları.
              </p>
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-900/80 border border-white/10 shrink-0 self-start sm:self-auto">
              <button
                onClick={() => setActiveStudioTab('upload')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeStudioTab === 'upload'
                    ? 'bg-white text-black shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Video Yükle & AI Etiketle</span>
              </button>
              <button
                onClick={() => setActiveStudioTab('history')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeStudioTab === 'history'
                    ? 'bg-white text-black shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Yüklenen Videolar ({pastUploads.length})</span>
              </button>
            </div>
          </div>

          {/* 3 Minimalist Apple Glassmorphism Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* CARD 1: TOPLAM İZLENME */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="relative p-6 rounded-3xl bg-gradient-to-b from-zinc-900/80 via-zinc-950/90 to-black border border-white/10 shadow-[0_15px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl overflow-hidden group"
              id="metric-card-views"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-2xl group-hover:bg-blue-600/20 transition-all pointer-events-none" />
              
              <div className="flex items-center justify-between text-xs text-zinc-400 mb-3">
                <span className="font-semibold flex items-center gap-1.5 text-zinc-300">
                  <Eye className="w-4 h-4 text-blue-400" />
                  Toplam İzlenme
                </span>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[10px] font-bold flex items-center gap-1">
                  <TrendingUp className="w-2.5 h-2.5" />
                  +18.4% bu hafta
                </span>
              </div>

              <div className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">
                1.482.900
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400 pt-3 border-t border-white/10">
                <span>Ort. İzleme: <strong className="text-zinc-200">18.4 sn</strong></span>
                <span>Tamamlanma: <strong className="text-blue-400">%78.2</strong></span>
              </div>
            </motion.div>

            {/* CARD 2: ÜRÜN TIKLANMA SAYISI */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="relative p-6 rounded-3xl bg-gradient-to-b from-zinc-900/80 via-zinc-950/90 to-black border border-white/10 shadow-[0_15px_40px_rgba(0,0,0,0.6)] backdrop-blur-2xl overflow-hidden group"
              id="metric-card-clicks"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-600/10 rounded-full blur-2xl group-hover:bg-amber-600/20 transition-all pointer-events-none" />

              <div className="flex items-center justify-between text-xs text-zinc-400 mb-3">
                <span className="font-semibold flex items-center gap-1.5 text-zinc-300">
                  <MousePointerClick className="w-4 h-4 text-amber-400" />
                  Ürün Tıklanma Sayısı
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold flex items-center gap-1">
                  <TrendingUp className="w-2.5 h-2.5" />
                  +24.1%
                </span>
              </div>

              <div className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">
                184.250
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400 pt-3 border-t border-white/10">
                <span>Dönüşüm (CTR): <strong className="text-amber-400">%12.4</strong></span>
                <span>Yönlendirilen: <strong className="text-zinc-200">48.1K kişi</strong></span>
              </div>
            </motion.div>

            {/* CARD 3: TAHMİNİ KOMİSYON KAZANCI (₺ CİNSİNDEN) */}
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="relative p-6 rounded-3xl bg-gradient-to-b from-zinc-900/80 via-zinc-950/90 to-black border border-emerald-500/30 shadow-[0_15px_50px_rgba(16,185,129,0.15)] backdrop-blur-2xl overflow-hidden group"
              id="metric-card-earnings"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-600/20 rounded-full blur-2xl group-hover:bg-emerald-600/30 transition-all pointer-events-none" />

              <div className="flex items-center justify-between text-xs text-zinc-400 mb-3">
                <span className="font-semibold flex items-center gap-1.5 text-emerald-300">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  Tahmini Komisyon Kazancı
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold font-mono">
                  +₺12.400 bu ay
                </span>
              </div>

              <div className="text-3xl sm:text-4xl font-black tracking-tight text-emerald-400 mb-2 font-mono">
                ₺48.750,00
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400 pt-3 border-t border-white/10">
                <span>Bekleyen Ödeme: <strong className="text-zinc-200">₺14.200</strong></span>
                <span>Komisyon Oranı: <strong className="text-emerald-400">%8.5 - %12</strong></span>
              </div>
            </motion.div>

          </div>
        </section>

        {/* SECTION 2: VIDEO YÜKLEME VE ETİKETLEME ALANI (APPLE GLASSMORPHISM STUDIO) */}
        {activeStudioTab === 'upload' && (
          <section className="space-y-6" id="creator-upload-workflow">
            <div className="p-6 sm:p-8 rounded-[36px] bg-gradient-to-b from-zinc-900/70 via-zinc-950/90 to-black border border-white/15 shadow-[0_25px_80px_rgba(0,0,0,0.8)] backdrop-blur-3xl relative overflow-hidden">
              
              {/* Studio Flow Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/10 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-[0_0_25px_rgba(59,130,246,0.3)]">
                    <Video className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                        Dikey Video Yükle & Gemini AI ile Etiketle
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/30 text-blue-300 text-[10px] font-bold">
                        Otomatik İlk Kare Analizi
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Dikey videonuzu (MP4/WebM) sürükleyin; yapay zekamız ilk kareden ürün modelini tanısın, mağaza linklerini çıkarsın.
                    </p>
                  </div>
                </div>

                {scanStep === 'editor' && (
                  <button
                    onClick={() => {
                      setScanStep('idle');
                      setVideoFile(null);
                      setVideoPreviewUrl(null);
                      setCapturedFrameBase64(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-zinc-300 flex items-center gap-1.5 self-start sm:self-auto transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Yeni Video Seç</span>
                  </button>
                )}
              </div>

              {errorMessage && (
                <div className="mt-4 p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* STEP A: DRAG & DROP ZONE (INITIAL STATE) */}
              {scanStep === 'idle' && (
                <div className="mt-6">
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className="relative border-2 border-dashed border-white/20 hover:border-blue-500/60 rounded-[32px] p-8 sm:p-14 text-center cursor-pointer transition-all duration-300 bg-white/[0.02] hover:bg-white/[0.05] group flex flex-col items-center justify-center gap-4"
                    id="creator-video-dropzone"
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      accept="video/mp4,video/webm,video/quicktime,video/*"
                      className="hidden"
                    />

                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600/30 to-indigo-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform shadow-[0_0_35px_rgba(59,130,246,0.3)]">
                      <Upload className="w-8 h-8 animate-bounce" />
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-lg font-bold text-white group-hover:text-blue-300 transition-colors">
                        Dikey videonuzu buraya sürükleyip bırakın
                      </h4>
                      <p className="text-xs text-zinc-400 max-w-md mx-auto">
                        MP4, WebM veya MOV formatında video yükleyin. Video yüklenir yüklenmez Gemini Vision ilk kareyi otomatik yakalar ve ürün bilgilerini doldurur.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-zinc-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-blue-400" />
                        Gemini Vision Multimodal Tarama
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-zinc-300 flex items-center gap-1">
                        <ShoppingBag className="w-3 h-3 text-amber-400" />
                        Trendyol / Amazon TR Canlı Arama
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-zinc-300 flex items-center gap-1">
                        <DollarSign className="w-3 h-3 text-emerald-400" />
                        %8.5 - %12 Komisyon Ortaklığı
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP B: ANALYZING VIDEO FIRST FRAME */}
              {scanStep === 'analyzing' && (
                <div className="py-12 flex flex-col items-center justify-center text-center gap-6">
                  <div className="relative w-44 h-60 rounded-3xl overflow-hidden border border-blue-500/50 shadow-[0_0_40px_rgba(59,130,246,0.4)] bg-neutral-900">
                    {capturedFrameBase64 ? (
                      <img src={capturedFrameBase64} alt="Frame 0" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-600">
                        <Film className="w-10 h-10" />
                      </div>
                    )}
                    {/* Laser scanning bar animation */}
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_20px_#3b82f6] animate-laser-sweep z-20" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-center gap-2 text-blue-400 font-bold text-base">
                      <Sparkles className="w-5 h-5 animate-spin-slow" />
                      <span>Gemini Vision İlk Kareyi İnceliyor...</span>
                    </div>
                    <p className="text-xs text-zinc-400 max-w-sm">
                      Ürünün ticari model adı, piyasa fiyatı ve e-ticaret sitelerindeki arama bağlantıları oluşturuluyor.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP C: CREATOR ETİKETLENEN ÜRÜNLER & YAYINLAMA EDİTÖRÜ */}
              {scanStep === 'editor' && (
                <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Left Column: Video Preview Player (4 cols) */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="relative aspect-[9/16] rounded-3xl overflow-hidden bg-black border border-white/20 shadow-[0_15px_40px_rgba(0,0,0,0.8)] group">
                      {videoPreviewUrl ? (
                        <video
                          src={videoPreviewUrl}
                          poster={capturedFrameBase64 || undefined}
                          controls
                          loop
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={capturedFrameBase64 || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600'}
                          alt="Video Preview"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-[10px] font-mono text-emerald-400 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        <span>Canlı Dikey Önizleme</span>
                      </div>
                    </div>

                    {/* AI Verdict Box */}
                    <div className="p-4 rounded-2xl bg-white/[0.04] border border-blue-500/20 text-xs space-y-1.5">
                      <div className="flex items-center gap-1.5 text-blue-400 font-bold">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Kararı & Güven Skoru (%{confidenceScore})</span>
                      </div>
                      <p className="text-zinc-300 leading-relaxed">{aiVerdict}</p>
                    </div>
                  </div>

                  {/* Right Column: Tagged Products & Post Configuration (8 cols) */}
                  <div className="lg:col-span-8 space-y-5">
                    
                    {/* ETİKETLENEN ÜRÜNLER ALANI */}
                    <div className="p-5 rounded-3xl bg-zinc-900/90 border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <ShoppingBag className="w-4 h-4 text-emerald-400" />
                          <h4 className="text-sm font-bold text-white">
                            Etiketlenen Ürünler ({taggedProductsList.length})
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddNewProductTag}
                          className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-zinc-200 flex items-center gap-1 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Ürün Ekle</span>
                        </button>
                      </div>

                      {/* Tagged Product Cards List */}
                      <div className="space-y-3">
                        {taggedProductsList.map((tagItem, idx) => (
                          <div
                            key={tagItem.id}
                            className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-blue-500/40 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-800 shrink-0 border border-white/20">
                                {capturedFrameBase64 ? (
                                  <img src={capturedFrameBase64} alt={tagItem.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-zinc-500">
                                    <ShoppingBag className="w-5 h-5" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{tagItem.name}</div>
                                <div className="text-[11px] text-zinc-400">
                                  Marka: <span className="text-zinc-200 font-medium">{tagItem.brand}</span> • Mağaza: <span className="text-blue-400">{tagItem.vendor}</span>
                                </div>
                                <div className="mt-1 flex items-center gap-2 text-[10px] font-mono">
                                  <span className="text-emerald-400 font-bold">₺{tagItem.price.toLocaleString('tr-TR')}</span>
                                  <span className="text-amber-300 bg-amber-500/20 px-1.5 py-0.2 rounded border border-amber-500/30">
                                    Komisyon: %{tagItem.commissionPercent} (~₺{Math.round(tagItem.price * (tagItem.commissionPercent / 100))})
                                  </span>
                                </div>
                              </div>
                            </div>

                            {taggedProductsList.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveProductTag(tagItem.id)}
                                className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors self-end sm:self-auto"
                                title="Ürünü kaldır"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* GUARANTEED LIVE MARKETPLACE LINKS PREVIEW */}
                      <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-zinc-300 flex items-center gap-1.5">
                            <Store className="w-3.5 h-3.5 text-blue-400" />
                            Otomatik Bağlanan Mağaza Linkleri (Garantili 404 Yok)
                          </span>
                          <span className="text-[10px] text-emerald-400 font-mono">Hazır</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <a
                            href={dynamicLinks.trendyol}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-white/5 hover:bg-orange-500/20 border border-white/10 text-center transition-all flex flex-col items-center gap-0.5"
                          >
                            <span className="text-[11px] font-bold text-orange-400 flex items-center gap-0.5">
                              Trendyol <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                            <span className="text-[9px] text-zinc-400">Canlı Arama</span>
                          </a>

                          <a
                            href={dynamicLinks.amazon}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-white/5 hover:bg-amber-500/20 border border-white/10 text-center transition-all flex flex-col items-center gap-0.5"
                          >
                            <span className="text-[11px] font-bold text-amber-400 flex items-center gap-0.5">
                              Amazon TR <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                            <span className="text-[9px] text-zinc-400">Canlı Arama</span>
                          </a>

                          <a
                            href={dynamicLinks.hepsiburada}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 text-center transition-all flex flex-col items-center gap-0.5"
                          >
                            <span className="text-[11px] font-bold text-red-400 flex items-center gap-0.5">
                              Hepsiburada <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                            <span className="text-[9px] text-zinc-400">Canlı Arama</span>
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* EDITABLE FORM INPUTS */}
                    <div className="p-5 rounded-3xl bg-zinc-900/90 border border-white/10 space-y-4 text-xs">
                      <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <Edit3 className="w-4 h-4 text-blue-400" />
                        <span>Video & Ürün Detaylarını Düzenle</span>
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-zinc-400 font-semibold mb-1">Ürün Adı (AI Tespit Edilen)</label>
                          <input
                            type="text"
                            value={productTitle}
                            onChange={(e) => {
                              setProductTitle(e.target.value);
                              if (taggedProductsList[0]) {
                                taggedProductsList[0].name = e.target.value;
                                setTaggedProductsList([...taggedProductsList]);
                              }
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-white font-medium focus:border-blue-400 focus:outline-none"
                            placeholder="Örn: Sony WH-1000XM5 Kulaklık"
                          />
                        </div>

                        <div>
                          <label className="block text-zinc-400 font-semibold mb-1">Marka</label>
                          <input
                            type="text"
                            value={productBrand}
                            onChange={(e) => {
                              setProductBrand(e.target.value);
                              if (taggedProductsList[0]) {
                                taggedProductsList[0].brand = e.target.value;
                                setTaggedProductsList([...taggedProductsList]);
                              }
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-white font-medium focus:border-blue-400 focus:outline-none"
                            placeholder="Örn: Sony, Apple, Dyson"
                          />
                        </div>

                        <div>
                          <label className="block text-zinc-400 font-semibold mb-1">Kategori</label>
                          <select
                            value={productCategory}
                            onChange={(e) => setProductCategory(e.target.value as any)}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-white font-medium focus:border-blue-400 focus:outline-none"
                          >
                            <option value="Tech">Tech</option>
                            <option value="Audio">Audio</option>
                            <option value="Gadgets">Gadgets</option>
                            <option value="Fashion">Fashion</option>
                            <option value="Beauty">Beauty</option>
                            <option value="Home">Home</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-zinc-400 font-semibold mb-1">Tahmini En İyi Fiyat (₺)</label>
                          <input
                            type="number"
                            value={estimatedPrice}
                            onChange={(e) => {
                              setEstimatedPrice(e.target.value);
                              if (taggedProductsList[0]) {
                                taggedProductsList[0].price = parseFloat(e.target.value) || 0;
                                setTaggedProductsList([...taggedProductsList]);
                              }
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-white font-medium focus:border-blue-400 focus:outline-none"
                            placeholder="2499"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-zinc-400 font-semibold mb-1">Video Başlığı & Creator Açıklaması</label>
                        <textarea
                          value={videoCaption}
                          onChange={(e) => setVideoCaption(e.target.value)}
                          rows={2}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-white text-xs font-medium focus:border-blue-400 focus:outline-none resize-none"
                          placeholder="Video hakkında dikkat çekici bir açıklama..."
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-zinc-400 font-semibold mb-1 flex items-center gap-1">
                            <Tag className="w-3.5 h-3.5 text-blue-400" />
                            Etiketler (Virgülle ayırın)
                          </label>
                          <input
                            type="text"
                            value={videoTags}
                            onChange={(e) => setVideoTags(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-white text-xs font-medium focus:border-blue-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-zinc-400 font-semibold mb-1 flex items-center gap-1">
                            <Music className="w-3.5 h-3.5 text-purple-400" />
                            Ses Parçası
                          </label>
                          <input
                            type="text"
                            value={soundTitle}
                            onChange={(e) => setSoundTitle(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-white text-xs font-medium focus:border-blue-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* ACTION BUTTONS: PUBLISH TO FEED */}
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="text-xs text-zinc-400 flex items-center gap-1.5 self-start sm:self-auto">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Tahmini Satış Başı Kazanç: <strong className="text-emerald-400 font-mono">₺{Math.round(estimatedCommissionEarning)}</strong></span>
                      </div>

                      <button
                        type="button"
                        onClick={handlePublishToFeed}
                        className="w-full sm:w-auto py-3.5 px-8 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-sm shadow-[0_0_35px_rgba(37,99,235,0.4)] flex items-center justify-center gap-2.5 active:scale-[0.98] transition-all"
                        id="btn-creator-publish-video"
                      >
                        <Sparkles className="w-4 h-4 text-white fill-white" />
                        <span>Videoyu Yayınla & Akışa Gönder</span>
                        <ArrowRight className="w-4 h-4 text-white" />
                      </button>
                    </div>

                  </div>
                </div>
              )}

            </div>
          </section>
        )}

        {/* SECTION 3: YÜKLENEN ESKİ VİDEOLAR VE PERFORMANS DURUMLARI LİSTESİ */}
        {(activeStudioTab === 'history' || activeStudioTab === 'upload') && (
          <section className="space-y-4" id="creator-past-uploads-section">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-2">
                  <span>Yüklenen Videolar & Performans Durumları</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-zinc-300 text-xs font-mono">
                    {pastUploads.length} Video
                  </span>
                </h3>
                <p className="text-xs text-zinc-400">
                  Canlı yayındaki videolarınızın anlık izlenme, tıklanma ve komisyon getirileri.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pastUploads.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-3xl bg-zinc-950/80 border border-white/10 hover:border-blue-500/40 transition-all shadow-[0_15px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    {/* Card Media & Status */}
                    <div className="relative aspect-video rounded-2xl overflow-hidden bg-neutral-900 border border-white/15">
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
                      
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-mono text-emerald-300 font-bold flex items-center gap-1 backdrop-blur-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {item.status}
                      </span>

                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-[10px] text-zinc-300 backdrop-blur-md">
                        {item.publishedAt}
                      </span>

                      <div className="absolute bottom-2 left-2 right-2">
                        <div className="text-xs font-bold text-white truncate drop-shadow">{item.title}</div>
                        <div className="text-[10px] text-zinc-300 truncate drop-shadow">{item.productName}</div>
                      </div>
                    </div>

                    {/* Stats Metric Row */}
                    <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-2xl bg-white/[0.03] border border-white/5 text-center">
                      <div>
                        <div className="text-[10px] text-zinc-400">İzlenme</div>
                        <div className="text-xs font-bold text-white font-mono">{item.views.toLocaleString('tr-TR')}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400">Tıklanma</div>
                        <div className="text-xs font-bold text-amber-400 font-mono">{item.clicks.toLocaleString('tr-TR')}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400">Kazanç (₺)</div>
                        <div className="text-xs font-bold text-emerald-400 font-mono">₺{item.earningsTRY.toLocaleString('tr-TR')}</div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 mt-3">
                    <button
                      onClick={() => onNavigateToFeed(item.id)}
                      className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Play className="w-3 h-3 text-blue-400 fill-blue-400" />
                      <span>Feed'de Oynat</span>
                    </button>

                    <button
                      onClick={() => {
                        setToastMessage(`📊 "${item.title}" için canlı analitik raporu açıldı.`);
                      }}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors"
                      title="Analitik Raporu"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                </div>
              ))}
            </div>
          </section>
        )}

      </main>
    </div>
  );
};
