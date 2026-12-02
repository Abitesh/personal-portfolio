'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { World } from '@/content/portfolio';
import { consumeWorldArrival, readSessionEntry } from '@/experience/hub-navigation';

export function WorldReturn({ world, secondary = false }: { world: World['slug']; secondary?: boolean }) {
  const link = useRef<HTMLAnchorElement>(null);
  const [returnToSpiral, setReturnToSpiral] = useState(false);
  useEffect(() => {
    function connectReturn() {
      const enabled = process.env.NEXT_PUBLIC_DAY3_REVIEW === '1' &&
        window.location.hostname === '127.0.0.1' &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches;
      setReturnToSpiral(enabled && readSessionEntry()?.role === world);
      if (!secondary && consumeWorldArrival(world)) link.current?.closest('section')?.querySelector('h1')?.focus({ preventScroll: true });
    }
    connectReturn();
  }, [world, secondary]);
  return (
    <Link ref={link} href={returnToSpiral ? '/#spiral' : '/#worlds'} className="back-link">
      {returnToSpiral ? secondary ? 'Spiral hub ↗' : '← Return to spiral' : '← All worlds'}
    </Link>
  );
}
