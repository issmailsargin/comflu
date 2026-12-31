import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck, Sparkles, TrendingDown } from 'lucide-react';
import { PriceHistoryPoint, ProductRegion, WorthBreakdown } from '../../types/commerce';
import { useCurrency, useLocale } from '../../context/LocaleContext';
import { analyzeDiscountAuthenticity } from '../../utils/regionPricing';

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
  currentLowest,
  aiComment,
}) => {
  const { t } = useLocale();
  const { formatPrice } = useCurrency();

  const historyPoints: PriceHistoryPoint[] =
    Array.isArray(priceHistory) && priceHistory.length >= 2
      ? priceHistory
      : (priceHistory30d.length >= 2 ? priceHistory30d : [100, 96, 94]).map((val, idx, arr) => {
          const daysAgo = Math.round(((arr.length - 1 - idx) / Math.max(1, arr.length - 1)) * 29);
          return {
            date: new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10),
            lowestPrice: val,
            store: 'Market Low',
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

  const authenticity = analyzeDiscountAuthenticity(currentVal, historyPoints, 'GLOBAL', 'USD');

  const isFake = authenticity.status === 'fake_discount';
  const isReal = authenticity.status === 'real_discount';
  const strokeColor = isFake ? '#F59E0B' : '#10B981';

  const badgeLabel = isReal
    ? t('discountReal')
    : isFake
    ? t('discountHigh')
    : t('discountFair');

  const metrics = [
    { label: t('metricQuality'), score: worthBreakdown.quality },
    { label: t('metricValue'), score: worthBreakdown.value },
    { label: t('metricSatisfaction'), score: worthBreakdown.satisfaction },
    { label: t('metricTrend'), score: worthBreakdown.trend },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-black/[0.08] bg-[#F8F9FB] p-4 text-[#0B0B0F] transition-colors duration-250 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white">
      {/* Top Worth the Price? & Trust Rating Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold tracking-wider text-[#52525B] uppercase dark:text-[#9CA3AF]">
            {t('worthItEyebrow')}
          </p>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono text-xl font-bold text-[#0B0B0F] tabular-nums dark:text-white">
              {valueScore.toFixed(1)}
            </span>
            <span className="text-xs font-medium text-[#52525B] dark:text-[#9CA3AF]">
              {t('priceScoreSuffix')}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#059669]/25 bg-[#059669]/10 px-3 py-1.5 text-right dark:border-[#10B981]/30 dark:bg-[#10B981]/10">
          <p className="inline-flex items-center gap-1 text-[10px] font-bold text-[#059669] uppercase dark:text-[#10B981]">
            <ShieldCheck className="h-3 w-3" />
            {t('trustScoreEyebrow')}
          </p>
          <p className="font-mono text-sm font-bold text-[#0B0B0F] tabular-nums dark:text-white">
            {t('verifiedPct', { pct: trustRating })}
          </p>
        </div>
      </div>

      {/* AI Price & Product Verdict */}
      {aiComment && (
        <div className="flex items-start gap-2 rounded-xl border border-black/[0.07] bg-white px-3 py-2.5 text-xs text-[#0B0B0F]/85 dark:border-white/[0.08] dark:bg-[#070709]/80 dark:text-white/85">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#3B82F6]" />
          <p className="leading-relaxed">{aiComment}</p>
        </div>
      )}

      {/* 4-Axis Breakdown Bars */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {metrics.map((m) => (
          <div key={m.label}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#52525B] dark:text-[#9CA3AF]">{m.label}</span>
              <span className="font-mono font-semibold text-[#0B0B0F] tabular-nums dark:text-white">
                {m.score.toFixed(1)}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-500 ease-comflu dark:bg-[#3B82F6]"
                style={{ width: `${Math.min(100, Math.max(10, m.score * 10))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 30-Day Price History Sparkline + Discount Authenticity Badge */}
      <div className="border-t border-black/[0.07] pt-3 dark:border-white/[0.08]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#0B0B0F] dark:text-white">
            <TrendingDown className="h-3.5 w-3.5 text-[#059669] dark:text-[#10B981]" />
            {t('priceChart30d')}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
              isReal
                ? 'border-[#059669]/30 bg-[#059669]/12 text-[#059669] dark:border-[#10B981]/35 dark:bg-[#10B981]/15 dark:text-[#10B981]'
                : isFake
                ? 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300'
                : 'border-black/[0.08] bg-black/[0.04] text-[#0B0B0F] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-white/85'
            }`}
          >
            {isReal ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" />
            ) : isFake ? (
              <AlertTriangle className="h-3 w-3 shrink-0" />
            ) : null}
            <span>{badgeLabel}</span>
          </span>
        </div>

        <div className="mt-2.5 flex items-center gap-3">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-12 w-full flex-1 overflow-visible"
            role="img"
            aria-label={t('priceChart30d')}
          >
            <defs>
              <linearGradient id="comfluSparkGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#comfluSparkGrad)" />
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
            <p className="text-[#52525B] dark:text-[#9CA3AF]">
              {t('highest30d')}{' '}
              <span className="font-semibold text-[#0B0B0F] dark:text-white/85">
                {formatPrice(maxVal)}
              </span>
            </p>
            <p className="text-[#52525B] dark:text-[#9CA3AF]">
              {t('avg30d')}{' '}
              <span className="font-semibold text-[#0B0B0F] dark:text-white/90">
                {formatPrice(authenticity.avg30d)}
              </span>
            </p>
            <p
              className={
                isFake
                  ? 'text-amber-600 dark:text-amber-300'
                  : 'text-[#059669] dark:text-[#10B981]'
              }
            >
              {t('nowPrice')} <span className="font-bold">{formatPrice(currentVal)}</span>
            </p>
          </div>
        </div>

        {dropFromHigh > 0 && !isFake && (
          <p className="mt-1.5 font-mono text-[10px] font-semibold text-[#059669] tabular-nums dark:text-[#10B981]">
            {t('cheaperThanPeak', { amount: formatPrice(dropFromHigh) })}
          </p>
        )}
      </div>
    </div>
  );
};
