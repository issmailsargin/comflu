import React from 'react';

interface ComfluLogoProps {
  variant?: 'mark' | 'horizontal' | 'stacked';
  size?: 'sm' | 'md' | 'lg';
  withBadge?: boolean;
  subtitle?: string;
  className?: string;
}

/**
 * Official Comflu geometric emblem:
 * Concentric double-stroke "C" with precision stepped notches at the upper-right
 * and lower-right open ends. Renders in deep midnight-navy (#0B1226) in Light Mode
 * and pure white (#FFFFFF) in Dark Mode.
 */
export const ComfluMarkSvg: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Outer geometric C stroke with upper-right & lower-right stepped notches */}
    <path
      d="M49.5 16.2L44.2 12.2L41.4 15.2A21.5 21.5 0 1 0 41.4 48.8L44.2 51.8L49.5 47.8"
      stroke="currentColor"
      strokeWidth="4.3"
      strokeLinecap="butt"
      strokeLinejoin="miter"
    />
    {/* Precision outer stepped corner caps echoing the reference emblem */}
    <path
      d="M45.8 19.6L42.3 16.8L39.6 19.6"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="butt"
      strokeLinejoin="miter"
    />
    <path
      d="M45.8 44.4L42.3 47.2L39.6 44.4"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="butt"
      strokeLinejoin="miter"
    />
    {/* Inner concentric bold C arc */}
    <path
      d="M41.8 22.8A13.6 13.6 0 1 0 41.8 41.2"
      stroke="currentColor"
      strokeWidth="4.3"
      strokeLinecap="butt"
    />
  </svg>
);

export const ComfluLogo: React.FC<ComfluLogoProps> = ({
  variant = 'horizontal',
  size = 'md',
  withBadge = true,
  subtitle,
  className = '',
}) => {
  const badgeClasses =
    size === 'sm'
      ? 'h-8 w-8 rounded-xl'
      : size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : 'h-10 w-10 rounded-2xl';

  const svgClasses =
    size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';

  const wordmarkClasses =
    size === 'sm'
      ? 'text-[15px]'
      : size === 'lg'
      ? 'text-xl'
      : 'text-base';

  const markNode = withBadge ? (
    <span
      className={`flex shrink-0 items-center justify-center border border-[#0B1226]/[0.08] bg-[#EEF4FF] text-[#0B1226] shadow-[0_4px_14px_rgba(11,18,38,0.08)] transition-colors duration-250 dark:border-white/[0.14] dark:bg-white/[0.08] dark:text-white dark:shadow-[0_4px_18px_rgba(0,0,0,0.45)] ${badgeClasses}`}
    >
      <ComfluMarkSvg className={svgClasses} />
    </span>
  ) : (
    <span className="flex shrink-0 items-center justify-center text-[#0B1226] dark:text-white">
      <ComfluMarkSvg className={svgClasses} />
    </span>
  );

  if (variant === 'mark') {
    return <span className={`inline-flex items-center justify-center ${className}`}>{markNode}</span>;
  }

  if (variant === 'stacked') {
    return (
      <span className={`inline-flex flex-col items-center gap-1.5 ${className}`}>
        {markNode}
        <span
          className={`font-display font-extrabold tracking-[0.06em] text-[#0B1226] uppercase dark:text-white ${wordmarkClasses}`}
        >
          Comflu
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}>
      {markNode}
      <span className="min-w-0">
        <span
          className={`block whitespace-nowrap font-display font-extrabold leading-tight tracking-[-0.02em] text-[#0B1226] dark:text-white ${wordmarkClasses}`}
        >
          Comflu
        </span>
        {subtitle && (
          <span className="block truncate text-[10px] font-medium text-[#52525B] dark:text-[#9CA3AF]">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
};
