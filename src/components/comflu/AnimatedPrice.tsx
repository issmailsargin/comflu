import React, { useEffect, useRef, useState } from 'react';
import { formatUSD } from '../../utils/pricing';

interface AnimatedPriceProps {
  value: number;
  className?: string;
  duration?: number;
}

export const AnimatedPrice: React.FC<AnimatedPriceProps> = ({
  value,
  className = '',
  duration = 360,
}) => {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const prevValueRef = useRef<number>(safeTarget * 0.72);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayValue(safeTarget);
      prevValueRef.current = safeTarget;
      hasMountedRef.current = true;
      return;
    }

    const from = hasMountedRef.current ? prevValueRef.current : safeTarget * 0.68;
    hasMountedRef.current = true;

    if (Math.abs(safeTarget - from) < 0.01) {
      setDisplayValue(safeTarget);
      prevValueRef.current = safeTarget;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Cubic ease-out matching Comflu silky motion
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (safeTarget - from) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayValue(safeTarget);
        prevValueRef.current = safeTarget;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevValueRef.current = safeTarget;
    };
  }, [safeTarget, duration]);

  return <span className={`tabular-nums ${className}`}>{formatUSD(displayValue)}</span>;
};
