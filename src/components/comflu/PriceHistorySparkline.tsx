import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck, Sparkles, TrendingDown } from 'lucide-react';
import { PriceHistoryPoint, ProductRegion, WorthBreakdown } from '../../types/commerce';
import { analyzeDiscountAuthenticity, formatRegionalPrice } from '../../utils/regionPricing';

interface PriceHistorySparklineProps {
  valueScore: number;
  trustRating: number;
  worthBreakdown: WorthBreakdown;
  priceHistory30d: number[];
  priceHistory?: PriceHistoryPoint[];
  region?: ProductRegion;
  currency?: 'TRY' | 'USD';
  currentLowest?: number;
  aiComment?: string;
}

export const PriceHistorySparkline: React.FC<PriceHistorySparklineProps> = ({
  valueScore,
  trustRating,
  worthBreakdown,
  priceHistory30d,
  priceHistory,
  region = 'GLOBAL',
  currency = 'USD',
  currentLowest,
  aiComment,
}) => {
  const historyPoints: PriceHistoryPoint[] =
    Array.isArray(priceHistory) && priceHistory.length >= 2
      ? priceHistory
      : (priceHistory30d.length >= 2 ? priceHistory30d : [100, 96, 94]).map((val, idx, arr) => {
          const daysAgo = Math.round(((arr.length - 1 - idx) / Math.max(1, arr.length - 1)) * 29);
          return {
            date: new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10),
            lowestPrice: val,
            store: region === 'TR' ? 'Piyasa En Düşük' : 'Market Low',
          };
        });

  const points = historyPoints.map((p) => p.lowestPrice);
  const minVal = Math.min(...points);
  const maxVal = Math.max(...points);
  const currentVal =
    typeof currentLowest === 'number' && currentLowest > 0
      ? currentLowest
      : points[points.length - 1];
  const span = Math.max(1, maxVal - minVal);

  const width = 220;
  const height = 46;
  const padX = 6;
  const padY = 6;

  const coords = points.map((p, idx) => {
    const x = padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (p - minVal) / span) * (height - padY * 2);
    return { x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(
    1
  )} ${height} Z`;

  const last = coords[coords.length - 1];
  const dropFromHigh = Math.max(0, maxVal - currentVal);

  const resolvedRegion: ProductRegion = region === 'TR' ? 'TR' : 'GLOBAL';
  const resolvedCurrency: 'TRY' | 'USD' = currency === 'TRY' ? 'TRY' : 'USD';

  const authenticity = analyzeDiscountAuthenticity(
    currentVal,
    historyPoints,
    resolvedRegion,
    resolvedCurrency
  );

  const isFake = authenticity.status === 'fake_discount';
  const isReal = authenticity.status === 'real_discount';
  const strokeColor = isFake ? '#F59E0B' : '#10B981';

  const metrics = [
    { label: resolvedRegion === 'TR' ? 'Kalite' : 'Quality', score: worthBreakdown.quality },
    { label: resolvedRegion === 'TR' ? 'Fiyat/Perf.' : 'Value', score: worthBreakdown.value },
    { label: resolvedRegion === 'TR' ? 'Memnuniyet' : 'Satisfaction', score: worthBreakdown.satisfaction },
    { label: resolvedRegion === 'TR' ? 'Trend' : 'Trend', score: worthBreakdown.trend },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-white">
      {/* Top Worth the Price? & Trust Rating Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
            {resolvedRegion === 'TR' ? 'Değer mi?' : 'Worth the Hype?'}
          </p>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {valueScore.toFixed(1)}
            </span>
            <span className="text-xs font-medium text-[#9CA3AF]">
              {resolvedRegion === 'TR' ? '/ 10 Fiyat Skoru' : '/ 10 Value Score'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1.5 text-right">
          <p className="inline-flex items-center gap-1 text-[10px] font-bold text-[#10B981] uppercase">
            <ShieldCheck className="h-3 w-3" />
            {resolvedRegion === 'TR' ? 'Güven Skoru' : 'Trust Rating'}
          </p>
          <p className="font-mono text-sm font-bold text-white tabular-nums">
            %{trustRating} {resolvedRegion === 'TR' ? 'Doğrulandı' : 'Verified'}
          </p>
        </div>
      </div>

      {/* AI Price & Product Verdict */}
      {aiComment && (
        <div className="flex items-start gap-2 rounded-xl border border-white/[0.08] bg-[#070709]/80 px-3 py-2.5 text-xs text-white/85">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
          <p className="leading-relaxed">{aiComment}</p>
        </div>
      )}

      {/* 4-Axis Breakdown Bars */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {metrics.map((m) => (
          <div key={m.label}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#9CA3AF]">{m.label}</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {m.score.toFixed(1)}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#3B82F6] transition-all duration-500 ease-comflu"
                style={{ width: `${Math.min(100, Math.max(10, m.score * 10))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 30-Day Price History Sparkline + Real/Fake Discount Authenticity Badge */}
      <div className="border-t border-white/[0.08] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-white">
            <TrendingDown className="h-3.5 w-3.5 text-[#10B981]" />
            {resolvedRegion === 'TR' ? '30 Günlük Fiyat Grafiği' : '30-Day Price History'}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
              isReal
                ? 'border-[#10B981]/35 bg-[#10B981]/15 text-[#10B981]'
                : isFake
                ? 'border-amber-400/35 bg-amber-400/15 text-amber-300'
                : 'border-white/[0.1] bg-white/[0.05] text-white/85'
            }`}
          >
            {isReal ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" />
            ) : isFake ? (
              <AlertTriangle className="h-3 w-3 shrink-0" />
            ) : null}
            <span>{authenticity.badgeText}</span>
          </span>
        </div>

        <p className="mt-1 text-[11px] leading-snug text-[#9CA3AF]">{authenticity.explanation}</p>

        <div className="mt-2 flex items-center gap-3">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-12 w-full flex-1 overflow-visible"
            role="img"
            aria-label={resolvedRegion === 'TR' ? '30 günlük fiyat grafiği' : '30-day price trend'}
          >
            <defs>
              <linearGradient id="comfluSparkGradDark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#comfluSparkGradDark)" />
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={last.x} cy={last.y} r="3.5" fill={strokeColor} />
          </svg>

          <div className="shrink-0 space-y-0.5 text-right font-mono text-[10px] tabular-nums">
            <p className="text-[#9CA3AF]">
              {resolvedRegion === 'TR' ? 'En Yüksek' : 'High'}{' '}
              <span className="font-semibold text-white/85">
                {formatRegionalPrice(maxVal, resolvedCurrency)}
              </span>
            </p>
            <p className="text-[#9CA3AF]">
              {resolvedRegion === 'TR' ? '30g Ort.' : '30d Avg'}{' '}
              <span className="font-semibold text-white/90">
                {formatRegionalPrice(authenticity.avg30d, resolvedCurrency)}
              </span>
            </p>
            <p className={isFake ? 'text-amber-300' : 'text-[#10B981]'}>
              {resolvedRegion === 'TR' ? 'Şimdi' : 'Now'}{' '}
              <span className="font-bold">{formatRegionalPrice(currentVal, resolvedCurrency)}</span>
            </p>
          </div>
        </div>

        {dropFromHigh > 0 && !isFake && (
          <p className="mt-1.5 font-mono text-[10px] font-semibold text-[#10B981] tabular-nums">
            {resolvedRegion === 'TR'
              ? `30 günün zirvesine göre ${formatRegionalPrice(dropFromHigh, resolvedCurrency)} daha uygun`
              : `${formatRegionalPrice(dropFromHigh, resolvedCurrency)} below 30d high`}
          </p>
        )}
      </div>
    </div>
  );
};
