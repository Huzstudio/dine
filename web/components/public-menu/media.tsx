'use client';
import { useCustomerLabels } from './language-context';
import Image from 'next/image';
import { useState } from 'react';
export function PublicImage({
  src,
  alt,
  width = 640,
  priority = false,
  className = '',
}: {
  src: string;
  alt: string;
  width?: number;
  priority?: boolean;
  className?: string;
}) {
  const labels = useCustomerLabels();
  const [failedSource, setFailedSource] = useState('');
  if (failedSource === src)
    return (
      <div
        className={`public-image-fallback ${className}`}
        role="img"
        aria-label={`${alt} — ${labels.imageFailed}`}
      />
    );
  // Bypass Next's public image cache so every media request rechecks the current publication.
  const image = (
    <Image
      className={className}
      src={`${src}?width=${width}`}
      alt={alt}
      width={width}
      height={width}
      unoptimized
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      onError={() => setFailedSource(src)}
    />
  );
  return width === 1280 ? (
    <picture>
      <source media="(max-width: 640px)" srcSet={`${src}?width=640`} />
      {image}
    </picture>
  ) : (
    image
  );
}
