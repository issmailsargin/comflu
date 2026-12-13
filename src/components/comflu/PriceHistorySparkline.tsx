import React from 'react';
import { ShieldCheck, TrendingDown } from 'lucide-react';
import { WorthBreakdown } from '../../types/commerce';
import { formatUSD } from '../../utils/pricing';

interface PriceHistorySparklineProps {
  valueScore: number;
  trustRating: number;
  worthBreakdown: WorthBreakdown;
  priceHistory30d: number[];
}

export const PriceHistorySparkline: React.FC<PriceHistorySparklineProps> = ({
  valueScore,
  trustRating,
  worthBreakdown,
  priceHistory30d,
}) => {
  const points = priceHistory30d.length >= 2 ? priceHistory30d : [100, 96, 94];
  const minVal = Math.min(...points);
  const maxVal = Math.max(...points);
  const currentVal = points[points.length - 1];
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

  const metrics = [
    { label: 'Quality', score: worthBreakdown.quality },
    { label: 'Value', score: worthBreakdown.value },
    { label: 'Satisfaction', score: worthBreakdown.satisfaction },
    { label: 'Trend', score: worthBreakdown.trend },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-4">
      {/* Top Worth the Price? & Trust Rating Row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Worth the Price?
          </p>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono text-xl font-bold text-slate-950 tabular-nums">
              {valueScore.toFixed(1)}
            </span>
            <span className="text-xs font-medium text-slate-400">/ 10 Value Score</span>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-right">
          <p className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 uppercase">
            <ShieldCheck className="h-3 w-3" />
            Trust Rating
          </p>
          <p className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
            {trustRating}% Verified
          </p>
        </div>
      </div>

      {/* 4-Axis Breakdown Bars */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {metrics.map((m) => (
          <div key={m.label}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">{m.label}</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {m.score.toFixed(1)}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full bg-slate-900 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(10, m.score * 10))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 30-Day Price History Sparkline */}
      <div className="border-t border-slate-200/70 pt-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
            <TrendingDown className="h-3.5 w-3.5 text-emerald-600" />
            30-Day Price History
          </span>
          {dropFromHigh > 0 ? (
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
              {formatUSD(dropFromHigh)} below 30d high
            </span>
          ) : (
            <span className="font-mono text-slate-400">Stable pricing</span>
          )}
        </div>

        <div className="mt-2 flex items-center gap-3">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-11 w-full flex-1 overflow-visible"
            role="img"
            aria-label="30-day price trend"
          >
            <defs>
              <linearGradient id="comfluSparkGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#comfluSparkGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="#059669"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={last.x} cy={last.y} r="3.5" fill="#059669" />
          </svg>

          <div className="shrink-0 space-y-0.5 text-right font-mono text-[10px] tabular-nums">
            <p className="text-slate-400">
              High <span className="font-semibold text-slate-700">{formatUSD(maxVal)}</span>
            </p>
            <p className="text-emerald-700">
              Now <span className="font-bold">{formatUSD(currentVal)}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
