import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Zap, ShieldCheck, ShoppingBag, ExternalLink, ArrowRight } from 'lucide-react';
import { CompressionResult } from '../utils/compressImage';

interface ProductScanSkeletonProps {
  compressionInfo?: CompressionResult | null;
  startTime?: number;
}

export const ProductScanSkeleton: React.FC<ProductScanSkeletonProps> = ({
  compressionInfo,
  startTime,
}) => {
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  useEffect(() => {
    const start = startTime || performance.now();
    const interval = setInterval(() => {
      setElapsedMs(Math.round(performance.now() - start));
    }, 45);

    return () => clearInterval(interval);
  }, [startTime]);

  const originalKb = compressionInfo
    ? (compressionInfo.originalSizeBytes / 1024).toFixed(0)
    : '4850';
  const compressedKb = compressionInfo
    ? (compressionInfo.compressedSizeBytes / 1024).toFixed(0)
    : '36';
  const ratio = compressionInfo
    ? compressionInfo.reductionPercentage
    : 99.2;

  return (
    <div className="w-full space-y-4 animate-fade-in" id="product-scan-skeleton">
      {/* Real-time Sub-Second Latency & Compression Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-zinc-900/90 border border-blue-500/30 text-xs">
        <div className="flex items-center gap-2">
          <div className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
          </div>
          <span className="font-mono font-bold text-cyan-300">
            {elapsedMs}ms
          </span>
          <span className="text-[10px] text-zinc-400 font-medium">
            (Hedef: &lt;800ms Sub-Second)
          </span>
        </div>

        {/* Bandwidth Savings */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] font-mono">
          <Zap className="w-3 h-3 text-emerald-400" />
          <span>{originalKb} KB ➔ {compressedKb} KB</span>
          <span className="font-bold">(-{ratio}%)</span>
        </div>
      </div>

      {/* Apple Glassmorphism Skeleton Card */}
      <div className="relative rounded-[28px] bg-zinc-900/80 backdrop-blur-2xl border border-white/15 p-5 shadow-2xl overflow-hidden">
        {/* Shimmer Sweep Effect */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none" />

        <div className="flex flex-col sm:flex-row gap-5">
          {/* Thumbnail Skeleton */}
          <div className="w-full sm:w-40 h-40 rounded-2xl bg-zinc-800/80 border border-white/10 relative overflow-hidden flex items-center justify-center shrink-0">
            <div className="flex flex-col items-center gap-2 text-zinc-500">
              <Sparkles className="w-6 h-6 animate-pulse text-blue-400" />
              <span className="text-[10px] font-mono text-zinc-400">Gemini Flash-Lite</span>
            </div>
          </div>

          {/* Details Skeleton */}
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between">
              {/* Brand Chip */}
              <div className="h-5 w-24 rounded-full bg-zinc-800 animate-pulse" />
              {/* Trust Score Chip */}
              <div className="h-5 w-16 rounded-full bg-zinc-800 animate-pulse" />
            </div>

            {/* Title Line 1 & 2 */}
            <div className="space-y-2">
              <div className="h-6 w-3/4 rounded-lg bg-zinc-800 animate-pulse" />
              <div className="h-4 w-1/2 rounded-lg bg-zinc-800/60 animate-pulse" />
            </div>

            {/* Price & Badge */}
            <div className="flex items-baseline gap-3 pt-1">
              <div className="h-8 w-28 rounded-lg bg-blue-500/20 animate-pulse" />
              <div className="h-5 w-20 rounded-md bg-emerald-500/20 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Live Marketplace Buttons Skeleton */}
        <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold mb-2">
            <span>Canlı Mağaza Arama Hatları Hazırlanıyor...</span>
            <span className="font-mono text-blue-400">Trendyol • Amazon • Google</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {['Trendyol', 'Amazon TR', 'Google Shopping', 'Google Lens'].map((name) => (
              <div
                key={name}
                className="h-10 rounded-xl bg-zinc-800/70 border border-white/10 flex items-center justify-center px-3 animate-pulse"
              >
                <div className="h-3 w-16 bg-zinc-700 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
