import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  focalPoint?: string;
  scale?: number;
}

export const MediaImage: React.FC<MediaImageProps> = ({
  src,
  alt,
  className = '',
  focalPoint = '50% 50%',
  scale = 1,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-black text-zinc-600 ${className}`}
        aria-label={alt}
      >
        <Package className="h-6 w-6 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={{
        objectPosition: focalPoint,
        transform: scale !== 1 ? `scale(${scale})` : undefined,
      }}
    />
  );
};
