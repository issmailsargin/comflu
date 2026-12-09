import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { 
  Sparkles, 
  ShieldCheck, 
  TrendingDown, 
  CheckCircle2, 
  ExternalLink, 
  ChevronRight, 
  X, 
  Layers, 
  ArrowUpRight, 
  Flame, 
  Zap, 
  ThumbsUp, 
  ThumbsDown, 
  ShoppingBag, 
  Award, 
  Check 
} from 'lucide-react';
import { ProductAnalysis, VendorDeal, DynamicIslandMode } from '../types';
import { getMarketplaceLinks, getGuaranteedVendorUrl } from '../utils/marketplaceUrls';
import { formatPrice } from '../utils/formatters';

interface AppleProductCardProps {
  product: ProductAnalysis;
  reelId?: string;
  mode: DynamicIslandMode;
  onModeChange: (mode: DynamicIslandMode) => void;
  onScanRequest?: () => void;
}

export const AppleProductCard: React.FC<AppleProductCardProps> = ({
  product,
  reelId,
  mode,
  onModeChange,
}) => {
  const [activeTab, setActiveTab] = useState<'compare' | 'trust' | 'specs'>('compare');
  const [selectedVendor, setSelectedVendor] = useState<VendorDeal>(
    product.vendors.find((v) => v.isLowest) || product.vendors[0]
  );
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  // 3D Tilt State
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });

  const marketplaceLinks = getMarketplaceLinks(product.productName);

  // Update selected vendor when product changes
  useEffect(() => {
    const lowest = product.vendors.find((v) => v.isLowest) || product.vendors[0];
    if (lowest) setSelectedVendor(lowest);
  }, [product]);

  // Handle 3D Tilt Mouse Move
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotX = -((y - centerY) / centerY) * 10;
    const rotY = ((x - centerX) / centerX) * 10;
    
    setRotateX(rotX);
    setRotateY(rotY);
    setGlarePos({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.18,
    });
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlarePos((prev) => ({ ...prev, opacity: 0 }));
  };

  // Trigger Buy Action with Confetti and guaranteed dynamic URL
  const handleBuyClick = (vendor: VendorDeal) => {
    if (reelId) {
      fetch(`/api/reels/${reelId}/click`, { method: 'POST' }).catch(() => {});
    }

    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.8 },
      colors: ['#3b82f6', '#10b981', '#f59e0b', '#ec4899'],
    });

    const targetUrl = getGuaranteedVendorUrl(vendor.vendor, product.productName, vendor.affiliateUrl);
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(null), 2500);
  };

  const lowestVendor = product.vendors.find((v) => v.isLowest) || product.vendors[0];
  const maxPrice = Math.max(...product.vendors.map((v) => v.price), product.vendors[0]?.price || 1);
  const minPrice = lowestVendor?.price || 0;
  const savings = Math.max(0, maxPrice - minPrice);

  return (
    <div className="w-full z-40">
      {/* 1. DYNAMIC ISLAND - MINI PILL (Default Floating Capsule) */}
      {mode === 'pill' && (
        <motion.div
          layoutId="dynamic-island-container"
          initial={{ y: 20, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 20, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          onClick={() => onModeChange('expanded')}
          className="mx-auto w-[94%] max-w-md apple-glass-pill rounded-full p-2.5 cursor-pointer hover:border-white/30 transition-all duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.7)] group"
          id="dynamic-island-pill"
        >
          <div className="flex items-center justify-between gap-3">
            {/* Left: Thumbnail & AI Indicator */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 border border-white/20 bg-neutral-800">
                <img
                  src={product.thumbnailUrl || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200'}
                  alt={product.productName}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-neutral-900 rounded-full"></span>
              </div>

              <div className="min-w-0 flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 animate-pulse" />
                    AI Doğrulandı
                  </span>
                  <span className="text-white/40 text-[10px]">•</span>
                  <span className="text-[11px] text-white/60 truncate">{product.brand}</span>
                </div>
                <h4 className="text-xs sm:text-sm font-semibold text-white line-clamp-2 break-words leading-tight max-w-[190px] sm:max-w-[240px]">
                  {product.productName}
                </h4>
              </div>
            </div>

            {/* Right: Price & Value Score Gauge */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right">
                <div className="text-[10px] text-white/50 uppercase tracking-wider">En İyi Fiyat</div>
                <div className="text-xs sm:text-sm font-bold text-emerald-400">
                  {formatPrice(lowestVendor?.price || 0)}
                </div>
              </div>

              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 group-hover:bg-white/20 group-hover:text-white transition-colors">
                <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* 2. DYNAMIC ISLAND - EXPANDED APPLE GLASS CARD WITH 3D TILT */}
      {mode === 'expanded' && (
        <motion.div
          layoutId="dynamic-island-container"
          initial={{ opacity: 0, scale: 0.92, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 30 }}
          transition={{ type: 'spring', stiffness: 350, damping: 26 }}
          className="w-full max-w-lg mx-auto perspective-1000"
          id="dynamic-island-expanded"
        >
          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
              transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
              transition: rotateX === 0 && rotateY === 0 ? 'transform 0.5s ease-out' : 'none',
            }}
            className="relative transform-style-3d apple-glass rounded-[28px] p-5 sm:p-6 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] border border-white/20 overflow-hidden"
          >
            {/* Dynamic Specular Glare Effect */}
            <div
              className="pointer-events-none absolute inset-0 rounded-[28px] transition-opacity duration-300"
              style={{
                background: `radial-gradient(circle 320px at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,${glarePos.opacity}), transparent 80%)`,
              }}
            />

            {/* Header: Brand, Close button, and AI Value Gauge */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-neutral-800/80 border border-white/20 shrink-0">
                  <img
                    src={product.thumbnailUrl || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300'}
                    alt={product.productName}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[9px] font-bold text-white/90">
                    {product.brand}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-medium">
                      <Sparkles className="w-3 h-3" />
                      Gemini Vision 2.5
                    </span>
                    <span className="text-white/40 text-xs">•</span>
                    <span className="text-xs text-white/60 truncate">{product.category}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white mt-0.5 line-clamp-2 break-words leading-snug">
                    {product.productName}
                  </h3>
                </div>
              </div>

              {/* Close / Collapse Button */}
              <button
                onClick={() => onModeChange('pill')}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
                id="btn-close-expanded"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* AI SCORE BAR & TRUST PILLS */}
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {/* Value Score (10.0 scale) */}
              <div className="p-3 rounded-2xl bg-zinc-900/60 border border-white/5 flex flex-col items-center justify-center text-center">
                <div className="flex items-center gap-1 text-[11px] text-zinc-400 mb-0.5">
                  <Award className="w-3 h-3 text-blue-400" />
                  Değer Skoru
                </div>
                <div className="text-lg font-bold text-blue-400 flex items-baseline gap-0.5">
                  <span>{product.valueScore.toFixed(1)}</span>
                  <span className="text-[11px] text-zinc-500 font-normal">/10</span>
                </div>
              </div>

              {/* Trust Score (100 scale) */}
              <div className="p-3 rounded-2xl bg-zinc-900/60 border border-white/5 flex flex-col items-center justify-center text-center">
                <div className="flex items-center gap-1 text-[11px] text-zinc-400 mb-0.5">
                  <ShieldCheck className="w-3 h-3 text-blue-400" />
                  Güven Skoru
                </div>
                <div className="text-lg font-bold text-white flex items-baseline gap-0.5">
                  <span>%{product.trustScore}</span>
                  <span className="text-[10px] text-blue-400 font-semibold ml-0.5">Onaylı</span>
                </div>
              </div>

              {/* Potential Savings */}
              <div className="p-3 rounded-2xl bg-zinc-900/60 border border-white/5 flex flex-col items-center justify-center text-center">
                <div className="flex items-center gap-1 text-[11px] text-zinc-400 mb-0.5">
                  <TrendingDown className="w-3 h-3 text-emerald-400" />
                  Tasarruf
                </div>
                <div className="text-xs sm:text-sm font-bold text-emerald-400 truncate w-full">
                  {savings > 0 ? `+${formatPrice(savings)}` : 'En İyi Fiyat'}
                </div>
              </div>
            </div>

            {/* AI VERDICT CALLOUT */}
            <div className="mb-4 p-3 rounded-2xl bg-zinc-900/70 border border-blue-500/20 text-xs text-zinc-300 leading-relaxed flex items-start gap-2.5 shadow-inner">
              <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-blue-400">AI Değerlendirmesi: </span>
                {product.aiVerdict}
              </div>
            </div>

            {/* TAB SELECTOR: COMPARE | TRUST | SPECS */}
            <div className="flex p-1 rounded-2xl bg-zinc-950/80 border border-white/10 mb-4">
              <button
                onClick={() => setActiveTab('compare')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'compare'
                    ? 'bg-zinc-800 text-white shadow-md'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
                id="tab-compare"
              >
                <Flame className="w-3.5 h-3.5 text-blue-400" />
                Fiyat Karşılaştır ({product.vendors.length})
              </button>

              <button
                onClick={() => setActiveTab('trust')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'trust'
                    ? 'bg-white/15 text-white shadow-sm font-semibold'
                    : 'text-white/60 hover:text-white'
                }`}
                id="tab-trust"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Güven & Avantajlar
              </button>

              <button
                onClick={() => setActiveTab('specs')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'specs'
                    ? 'bg-white/15 text-white shadow-sm font-semibold'
                    : 'text-white/60 hover:text-white'
                }`}
                id="tab-specs"
              >
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                Özellikler
              </button>
            </div>

            {/* TAB 1: COMPARE (FİYAT KARŞILAŞTIRMA LİSTESİ) */}
            {activeTab === 'compare' && (
              <div className="space-y-2 mb-4 max-h-[190px] overflow-y-auto pr-1 no-scrollbar">
                {product.vendors.map((vendor) => (
                  <div
                    key={vendor.id}
                    onClick={() => setSelectedVendor(vendor)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      vendor.id === selectedVendor.id
                        ? 'bg-white/15 border-emerald-500/60 shadow-[0_4px_20px_rgba(16,185,129,0.15)]'
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                    id={`vendor-card-${vendor.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                        <img
                          src={vendor.logo}
                          alt={vendor.vendor}
                          className="max-h-full max-w-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h5 className="text-xs font-semibold text-white truncate">{vendor.vendor}</h5>
                          {vendor.isLowest && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                              EN UCUZ
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-white/50">
                          <span>⭐ {vendor.sellerRating} ({vendor.sellerReviewCount}+)</span>
                          <span>•</span>
                          <span className="text-white/70">{vendor.shippingTime}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs sm:text-sm font-bold text-white">
                        {formatPrice(vendor.price)}
                      </div>
                      {vendor.originalPrice && vendor.originalPrice > vendor.price && (
                        <div className="text-[10px] text-white/40 line-through">
                          {formatPrice(vendor.originalPrice)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 2: TRUST & PROS / CONS */}
            {activeTab === 'trust' && (
              <div className="space-y-3 mb-4 max-h-[190px] overflow-y-auto pr-1 no-scrollbar text-xs">
                {/* Fraud Risk Guarantee */}
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-emerald-300">Orijinallik Garantisi</div>
                      <div className="text-[11px] text-white/70">
                        {product.fraudRiskReasoning || 'Yetkili distribütör garantili, taklit ürün riski <%0.1'}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    GÜVENLİ
                  </span>
                </div>

                {/* Pros */}
                <div className="space-y-1.5">
                  <div className="font-semibold text-white/80 flex items-center gap-1.5 text-[11px]">
                    <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
                    Öne Çıkan Artıları
                  </div>
                  {product.pros.map((pro, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-white/75 text-[11px] pl-1">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{pro}</span>
                    </div>
                  ))}
                </div>

                {/* Cons */}
                <div className="space-y-1.5">
                  <div className="font-semibold text-white/80 flex items-center gap-1.5 text-[11px]">
                    <ThumbsDown className="w-3.5 h-3.5 text-amber-400" />
                    Dikkat Edilmesi Gerekenler
                  </div>
                  {product.cons.map((con, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-white/75 text-[11px] pl-1">
                      <span className="text-amber-400 font-bold">!</span>
                      <span>{con}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: TECHNICAL SPECS */}
            {activeTab === 'specs' && (
              <div className="space-y-2 mb-4 max-h-[190px] overflow-y-auto pr-1 no-scrollbar text-xs">
                {Object.entries(product.specs).map(([key, val]) => (
                  <div
                    key={key}
                    className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between"
                  >
                    <span className="text-white/60 font-medium">{key}</span>
                    <span className="text-white font-semibold text-right max-w-[60%] truncate">{val}</span>
                  </div>
                ))}
              </div>
            )}

            {/* GUARANTEED CANLI ARAMA MOTORU BAR (Trendyol, Amazon, Hepsiburada, Google Lens) */}
            <div className="mb-4 p-3 rounded-2xl bg-zinc-950/90 border border-blue-500/20">
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="font-bold text-zinc-300 flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-blue-400" />
                  Canlı Mağaza & Google Lens Arama
                </span>
                <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Garantili Arama
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <a
                  href={marketplaceLinks.trendyol}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-orange-500/20 border border-white/10 hover:border-orange-500/40 text-center transition-all flex items-center justify-center gap-1.5 group"
                >
                  <span className="text-xs font-bold text-orange-400 group-hover:underline">Trendyol</span>
                  <ExternalLink className="w-3 h-3 text-orange-400 group-hover:translate-x-0.5 transition-transform" />
                </a>

                <a
                  href={marketplaceLinks.amazon}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-500/40 text-center transition-all flex items-center justify-center gap-1.5 group"
                >
                  <span className="text-xs font-bold text-amber-400 group-hover:underline">Amazon TR</span>
                  <ExternalLink className="w-3 h-3 text-amber-400 group-hover:translate-x-0.5 transition-transform" />
                </a>

                <a
                  href={marketplaceLinks.hepsiburada}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/40 text-center transition-all flex items-center justify-center gap-1.5 group"
                >
                  <span className="text-xs font-bold text-red-400 group-hover:underline">Hepsiburada</span>
                  <ExternalLink className="w-3 h-3 text-red-400 group-hover:translate-x-0.5 transition-transform" />
                </a>

                <a
                  href={marketplaceLinks.googleLens}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 rounded-xl bg-white/5 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-500/40 text-center transition-all flex items-center justify-center gap-1.5 group"
                >
                  <span className="text-xs font-bold text-emerald-400 group-hover:underline">Google Lens</span>
                  <ExternalLink className="w-3 h-3 text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>
            </div>

            {/* ACTION FOOTER: PROMO CODE & BUY CTA */}
            <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center gap-2.5">
              {/* Coupon Code Pill */}
              <button
                onClick={() => handleCopyCoupon('COMFLU10')}
                className="w-full sm:w-auto px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-white/90 flex items-center justify-center gap-2 transition-colors shrink-0"
                id="btn-copy-coupon"
              >
                {copiedCoupon ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Kupon Kopyalandı!</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Kupon: <strong>COMFLU10</strong> (Ekstra %10)</span>
                  </>
                )}
              </button>

              {/* Direct Buy Button */}
              <button
                onClick={() => handleBuyClick(selectedVendor)}
                className="w-full flex-1 py-3.5 px-5 rounded-2xl bg-white hover:bg-zinc-200 text-black font-extrabold text-xs sm:text-sm shadow-[0_10px_30px_rgba(255,255,255,0.15)] flex items-center justify-center gap-2 group transition-all duration-200 active:scale-[0.98]"
                id="btn-buy-now"
              >
                <ShoppingBag className="w-4 h-4 text-black" />
                <span className="truncate">En Uygun Mağazaya Git ({selectedVendor.vendor} • {formatPrice(selectedVendor.price)})</span>
                <ArrowUpRight className="w-4 h-4 text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
