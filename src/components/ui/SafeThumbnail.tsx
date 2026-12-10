import { useEffect, useState } from 'react';

const DEFAULT_FALLBACK = '/thumbnails/embedded-mcu.svg';

function getFallbackThumbnailForCategory(categorySlugOrName?: string): string {
  const key = (categorySlugOrName ?? '').toLowerCase();
  if (key.includes('robot')) return '/thumbnails/robotics-lidar.svg';
  if (key.includes('ai') || key.includes('ml')) return '/thumbnails/ai-neural.svg';
  if (key.includes('web') || key.includes('software') || key.includes('dev')) {
    return '/thumbnails/web-dashboard.svg';
  }
  if (key.includes('news') || key.includes('chip')) return '/thumbnails/news-chip.svg';
  if (key.includes('pcb') || key.includes('hardware') || key.includes('electronics')) {
    return '/thumbnails/electronics-pcb.svg';
  }
  return DEFAULT_FALLBACK;
}

interface SafeThumbnailProps {
  src?: string | null;
  alt: string;
  fallbackSrc?: string;
  categoryHint?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeThumbnail({
  src,
  alt,
  fallbackSrc,
  categoryHint,
  className = 'h-full w-full object-cover',
  loading = 'lazy',
}: SafeThumbnailProps) {
  const resolvedFallback = fallbackSrc ?? getFallbackThumbnailForCategory(categoryHint);
  const initialSrc = src && src.trim().length > 0 ? src : resolvedFallback;
  const [imgSrc, setImgSrc] = useState(initialSrc);

  useEffect(() => {
    setImgSrc(src && src.trim().length > 0 ? src : resolvedFallback);
  }, [src, resolvedFallback]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={loading}
      className={className}
      onError={() => {
        if (imgSrc !== resolvedFallback) {
          setImgSrc(resolvedFallback);
        }
      }}
    />
  );
}
