'use client';

import { useEffect, useRef } from 'react';
import styles from './scene.module.css';

type Kind = 'studio' | 'court';

export function SceneHost({ kind, links, hideLinks = false }: { kind: Kind; hideLinks?: boolean; links: readonly { href: string; label: string }[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const anchors = useRef<(HTMLAnchorElement | null)[]>([]);
  const turn = useRef<(angle: number) => void>(null);

  useEffect(() => {
    const host = viewport.current;
    if (!host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let release: (() => void) | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      const model = kind === 'studio' ? import('./studio-scene') : import('./court-scene');
      void Promise.all([import('./scene-renderer'), model]).then(([{ mountScene }, { makeScene }]) => {
        if (cancelled) return;
        const controller = mountScene(host, makeScene, index => anchors.current[index]?.click());
        turn.current = controller.turn;
        release = controller.dispose;
      }).catch(() => { if (!cancelled) host.dataset.day5Scene = 'fallback'; });
    }, { rootMargin: '140px' });
    observer.observe(host);
    return () => { cancelled = true; observer.disconnect(); turn.current = null; release?.(); };
  }, [kind]);

  return (
    <figure className={`${styles.figure} ${styles[kind]}`}>
      <div ref={viewport} aria-hidden="true" className={styles.viewport} data-day5-scene="fallback">
        <div className={styles.fallback}>
          <i /><b /><em />
        </div>
      </div>
      <figcaption>
        <span>{kind === 'studio' ? 'Editing studio · Review models' : 'Court and ball · Review models'}</span>
        <div className={styles.links}>
          {links.map(({ href, label }, i) => (
            <a key={`${href}-${i}`} href={href} hidden={hideLinks} style={hideLinks ? { display: 'none' } : undefined} ref={element => { anchors.current[i] = element; }}>{label} ↘</a>
          ))}
          {kind === 'court' && <button data-ball-control type="button" onClick={() => turn.current?.(.55)}>Turn ball</button>}
        </div>
      </figcaption>
    </figure>
  );
}
