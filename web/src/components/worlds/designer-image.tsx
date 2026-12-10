'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';

/** Same-origin, already optimized private media must bypass Next's image cache. */
export function DesignerImage({ src, alt, className, fallback, eager = false }: {
  src: string;
  alt: string;
  className?: string;
  fallback: ReactNode;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (failed === src) return <>{fallback}</>;
  return <Image src={src} alt={alt} fill unoptimized sizes="(max-width: 700px) 90vw, 760px"
    loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
    className={className} style={{ objectFit: 'contain' }} data-designer-art={src.slice('/designer-media/'.length)}
    onError={() => setFailed(src)} />;
}
