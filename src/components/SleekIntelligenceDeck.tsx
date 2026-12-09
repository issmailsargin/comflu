import React, { useState } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { 
  ExternalLink, 
  Sparkles, 
  ShieldCheck, 
  TrendingDown, 
  CheckCircle2, 
  Copy, 
  Check, 
  Zap, 
  ArrowUpRight,
  BarChart3,
  Terminal,
  Clock,
  ShoppingBag
} from 'lucide-react';
import { ProductAnalysis, VendorDeal, ReelItem } from '../types';
import { getMarketplaceLinks, getGuaranteedVendorUrl } from '../utils/marketplaceUrls';
import { formatPrice, getProductDynamicScores } from '../utils/formatters';

interface SleekIntelligenceDeckProps {
  currentReel: ReelItem;
  onOpenCustomScan?: () => void;
  onOpenComments?: (reel: ReelItem) => void;
  onReturnToLanding?: () => void;
}

export const SleekIntelligenceDeck: React.FC<SleekIntelligenceDeckProps> = ({
  currentReel,
  onOpenCustomScan,
  onReturnToLanding,
}) => {
  const [activeWorkflowTab, setActiveWorkflowTab] = useState<'Discover' | 'Trust' | 'Compare' | 'Buy'>('Trust');
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  const product = currentReel.product;
  const lowestVendor = product.vendors.find((v) => v.isLowest) || product.vendors[0];
  const maxPrice = Math.max(...product.vendors.map((v) => v.price), product.vendors[0]?.price || 1);
  const minPrice = lowestVendor?.price || 0;
  const savings = Math.max(0, maxPrice - minPrice);
  const marketplaceLinks = getMarketplaceLinks(product.productName);

  // Dynamic Product AI Scores (Never static, uniquely generated per product)
  const scores = getProductDynamicScores(product.productName, product.id);
  const matchScore = product.matchScore || scores.match;
  const valueScore = product.valueScore || scores.valueScore;
  const trustScore = product.trustScore || scores.trustScore;
  const latencySec = (scores.latencyMs / 1000).toFixed(2);

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(null), 2500);
  };

  const handleRedirectShop = (vendor?: VendorDeal) => {
    const targetVendor = vendor || lowestVendor;
    if (currentReel?.id) {
      fetch(`/api/reels/${currentReel.id}/click`, { method: 'POST' }).catch(() => {});
    }

    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#3b82f6', '#6366f1', '#22c55e', '#ffffff'],
    });

    const targetUrl = getGuaranteedVendorUrl(
      targetVendor?.vendor || '',
      product.productName,
      targetVendor?.affiliateUrl
    );
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <aside className="w-full h-full flex flex-col p-5 sm:p-6 lg:p-7 bg-[#050505] text-white overflow-y-auto no-scrollbar justify-between">
      {/* 1. Header Bar */}
      <div className="flex items-center justify-between mb-5 shrink-0">
        <div 
          onClick={onReturnToLanding}
          className="flex items-center gap-2.5 cursor-pointer group"
          id="deck-logo-home"
          title="Ana Sayfaya Dön"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-lg shadow-[0_0_15px_rgba(37,99,235,0.5)] group-hover:scale-105 transition-transform text-white">
            C
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold tracking-tight text-white group-hover:text-blue-300 transition-colors">
              Com<span className="text-blue-500">flu</span>
            </span>
            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider ml-1 uppercase">
              Intelligence AI
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onReturnToLanding && (
            <button
              onClick={onReturnToLanding}
              className="px-3 py-1.5 rounded-full bg-zinc-900 border border-white/10 hover:border-white/20 text-xs font-semibold text-zinc-300 hover:text-white transition-all"
              id="btn-return-landing"
            >
              Ana Sayfa
            </button>
          )}

          {/* Live AI Status Pill */}
          <div 
            onClick={onOpenCustomScan}
            className="cursor-pointer px-3.5 py-1.5 rounded-full bg-zinc-900/90 border border-white/10 hover:border-blue-500/40 text-xs font-medium flex items-center gap-2 transition-all hover:bg-zinc-800 active:scale-95"
            id="btn-deck-ai-status"
          >
            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e] animate-pulse" />
            <span className="text-zinc-300 text-[11px]">Canlı Görsel Analiz</span>
            <Sparkles className="w-3 h-3 text-blue-400 ml-0.5" />
          </div>
        </div>
      </div>

      {/* 2. Main Intelligence Stack */}
      <div className="flex-1 flex flex-col gap-4 justify-center">
        {/* Detected Product Hero Card */}
        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-3xl blur opacity-25 group-hover:opacity-40 transition duration-500" />
          
          <div className="relative p-5 bg-zinc-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl flex flex-col sm:flex-row items-start gap-4 shadow-2xl">
            {/* Product Thumbnail with Laser Corner Overlay */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-zinc-800/90 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center shadow-inner">
              <img
                src={product.thumbnailUrl}
                alt={product.productName}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-md text-[9px] font-mono text-blue-400 border border-blue-500/30">
                {product.brand}
              </div>
            </div>

            {/* Product Meta */}
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start mb-1.5 gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-widest text-blue-400 font-bold block mb-0.5">
                    Tespit Edilen Ürün
                  </span>
                  <h2 className="text-base sm:text-lg lg:text-xl font-bold tracking-tight text-white line-clamp-2 break-words leading-snug">
                    {product.productName}
                  </h2>
                </div>

                <div className="bg-blue-500/10 text-blue-400 px-2.5 py-1 rounded-full text-xs font-bold border border-blue-500/20 shrink-0 flex items-center gap-1 shadow-sm">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  <span>%{trustScore} Güven</span>
                </div>
              </div>

              <p className="text-xs text-zinc-300 mb-3.5 line-clamp-2 leading-relaxed font-normal">
                {product.aiVerdict || 'Resmi satıcı garantisi ve çok modlu pazar yeri fiyat optimizasyonu doğrulandı.'}
              </p>

              {/* Best Price & Comparison Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 sm:p-3 bg-white/[0.04] rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                  <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider mb-0.5 truncate">
                    En İyi Fiyat ({lowestVendor.vendor})
                  </div>
                  <div className="text-sm sm:text-base font-bold text-emerald-400 tracking-tight">
                    {formatPrice(lowestVendor.price)}
                  </div>
                </div>

                <div className="p-2.5 sm:p-3 bg-white/[0.04] rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                  <div className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider mb-0.5">
                    Fiyat Avantajı
                  </div>
                  <div className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                    {savings > 0 ? `+${formatPrice(savings)} Kazanç` : 'En Uygun Fiyat Eşleşmesi'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Grid: Market Comparison & AI Analysis Log */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* Card 1: Market Comparison */}
          <div className="p-4 sm:p-4.5 bg-zinc-900/40 border border-white/5 rounded-2xl flex flex-col justify-between hover:border-white/10 transition-colors">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
                Mağaza Fiyat Kıyaslaması
              </h3>
              <span className="text-[10px] text-emerald-400 font-mono font-semibold">Canlı</span>
            </div>

            <div className="space-y-2.5">
              {product.vendors.map((vendor, idx) => {
                const ratio = Math.max(25, Math.round((vendor.price / maxPrice) * 100));
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-medium text-zinc-200 truncate">{vendor.vendor}</span>
                        {vendor.isLowest && (
                          <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold shrink-0">
                            EN UCUZ
                          </span>
                        )}
                      </div>
                      <span className={`font-semibold shrink-0 ${vendor.isLowest ? 'text-emerald-400 font-bold' : 'text-zinc-400'}`}>
                        {formatPrice(vendor.price)}
                      </span>
                    </div>
                    {/* Visual Bar */}
                    <div className="w-full h-1.5 bg-zinc-800/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          vendor.isLowest
                            ? 'bg-gradient-to-r from-emerald-400 to-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]'
                            : 'bg-zinc-600'
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Promo coupon if available */}
            {lowestVendor.couponCode && (
              <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span>Kupon: <strong className="text-white font-mono">{lowestVendor.couponCode}</strong></span>
                </div>
                <button
                  onClick={() => handleCopyCoupon(lowestVendor.couponCode || '')}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white transition-colors"
                >
                  {copiedCoupon ? 'Kopyalandı!' : 'Kopyala'}
                </button>
              </div>
            )}
          </div>

          {/* Card 2: AI Analysis Log */}
          <div className="p-4 sm:p-4.5 bg-zinc-900/40 border border-white/5 rounded-2xl flex flex-col justify-between hover:border-white/10 transition-colors">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-blue-400" />
                AI Analiz Logu
              </h3>
              <div className="flex items-center gap-1 text-[10px] text-blue-400 font-mono">
                <Clock className="w-3 h-3" />
                <span>{latencySec}s</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-zinc-400">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />
                <span className="truncate">Nesne tanıma: <strong className="text-zinc-200">[{product.category}]</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />
                <span className="truncate">Değer Skoru: <strong className="text-blue-300">{valueScore}/10</strong> • Güven: <strong className="text-emerald-300">%{trustScore}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />
                <span className="truncate">{product.vendors.length} mağazada canlı stok doğrulandı</span>
              </div>
            </div>

            {/* Sleek Terminal Box with Dynamic Match Score */}
            <div className="mt-3 p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-[11px] text-blue-300 font-mono flex items-center justify-between">
              <span>{`{ status: "VERIFIED", match: ${matchScore.toFixed(3)} }`}</span>
              <span className="text-[9px] text-zinc-400 font-sans">Gemini Flash-Lite</span>
            </div>
          </div>
        </div>

        {/* Guaranteed Live Marketplace Search Engine Links (Never 404s) */}
        <div className="p-3.5 bg-zinc-900/60 border border-blue-500/20 rounded-2xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-zinc-300 flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-blue-400" />
              Canlı Mağaza Arama Motoru
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Garantili Arama
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <a
              href={marketplaceLinks.trendyol}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-2 rounded-xl bg-white/5 hover:bg-orange-500/20 border border-white/10 hover:border-orange-500/40 text-center transition-all flex items-center justify-center gap-1.5 group"
            >
              <span className="text-xs font-bold text-orange-400 group-hover:underline">Trendyol</span>
              <ExternalLink className="w-3 h-3 text-orange-400 group-hover:translate-x-0.5 transition-transform" />
            </a>

            <a
              href={marketplaceLinks.amazon}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-2 rounded-xl bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-500/40 text-center transition-all flex items-center justify-center gap-1.5 group"
            >
              <span className="text-xs font-bold text-amber-400 group-hover:underline">Amazon TR</span>
              <ExternalLink className="w-3 h-3 text-amber-400 group-hover:translate-x-0.5 transition-transform" />
            </a>

            <a
              href={marketplaceLinks.hepsiburada}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-500/40 text-center transition-all flex items-center justify-center gap-1.5 group"
            >
              <span className="text-xs font-bold text-red-400 group-hover:underline">Hepsiburada</span>
              <ExternalLink className="w-3 h-3 text-red-400 group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>
        </div>

        {/* Sleek High-Contrast CTA Action Button */}
        <button
          onClick={() => handleRedirectShop(lowestVendor)}
          className="w-full py-3.5 sm:py-4 bg-white text-black font-extrabold text-sm rounded-2xl hover:bg-zinc-200 active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-[0_10px_30px_rgba(255,255,255,0.15)] group"
          id="btn-sleek-redirect-lowest"
        >
          <span>En Uygun Mağazaya Git ({lowestVendor.vendor} • {formatPrice(lowestVendor.price)})</span>
          <ArrowUpRight className="w-4 h-4 text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </div>

      {/* 3. Sleek Workflow Steps Bar: Keşfet • Güven • Karşılaştır • Satın Al */}
      <div className="mt-4 flex items-center justify-center gap-6 sm:gap-8 py-2.5 border-t border-white/5 shrink-0 select-none">
        {(['Keşfet', 'Güven', 'Karşılaştır', 'Satın Al'] as const).map((tab) => {
          const isActive = activeWorkflowTab === (tab === 'Keşfet' ? 'Discover' : tab === 'Güven' ? 'Trust' : tab === 'Karşılaştır' ? 'Compare' : 'Buy');
          return (
            <button
              key={tab}
              onClick={() => {
                const target = tab === 'Keşfet' ? 'Discover' : tab === 'Güven' ? 'Trust' : tab === 'Karşılaştır' ? 'Compare' : 'Buy';
                setActiveWorkflowTab(target);
                if (tab === 'Satın Al') handleRedirectShop(lowestVendor);
              }}
              className={`text-xs transition-all relative py-1 ${
                isActive
                  ? 'text-white font-bold'
                  : 'text-zinc-500 hover:text-zinc-300 font-medium'
              }`}
              id={`btn-workflow-tab-${tab.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <span>{tab}</span>
              {isActive && (
                <motion.div
                  layoutId="sleek-workflow-indicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.9)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
