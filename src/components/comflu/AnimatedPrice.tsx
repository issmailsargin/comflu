import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useCurrency } from '../../context/LocaleContext';

interface AnimatedPriceProps {
  /** Base product price strictly anchored in USD */
  value?: number;
  /** Backward-compatible alias for value (USD base) */
  amount?: number;
  className?: string;
  duration?: number;
  showDecimals?: boolean;
}

export const AnimatedPrice: React.FC<AnimatedPriceProps> = ({
  value,
  amount,
  className = '',
  duration = 320,
  showDecimals,
}) => {
  const { currency, formatPrice } = useCurrency();
  const rawInput = typeof value === 'number' ? value : typeof amount === 'number' ? amount : 0;
  const safeTarget = Number.isFinite(rawInput) ? rawInput : 0;

  const [displayUsd, setDisplayUsd] = useState<number>(safeTarget);
  const prevValueRef = useRef<number>(safeTarget * 0.78);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayUsd(safeTarget);
      prevValueRef.current = safeTarget;
      hasMountedRef.current = true;
      return;
    }

    const from = hasMountedRef.current ? prevValueRef.current : safeTarget * 0.74;
    hasMountedRef.current = true;

    if (Math.abs(safeTarget - from) < 0.01) {
      setDisplayUsd(safeTarget);
      prevValueRef.current = safeTarget;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (safeTarget - from) * eased;
      setDisplayUsd(current);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayUsd(safeTarget);
        prevValueRef.current = safeTarget;
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      prevValueRef.current = safeTarget;
    };
  }, [safeTarget, duration]);

  return (
    <motion.span
      key={currency}
      initial={{ opacity: 0.72, scale: 0.94, y: 2 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={`inline-block tabular-nums ${className}`}
    >
      {formatPrice(displayUsd, { showDecimals })}
    </motion.span>
  );
};
