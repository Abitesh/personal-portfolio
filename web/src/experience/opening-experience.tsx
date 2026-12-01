'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import { shotAt, shots, showPortrait } from './timeline';
import styles from './opening.module.css';

const ProxyCanvas = dynamic(() => import('./proxy-canvas'), { ssr: false, loading: () => <div className={styles.loading}>Preparing scene…</div> });

export function OpeningExperience() {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [shot, setShot] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function configure() {
      if (preference.matches) { setEnabled(false); return; }
      try {
        const context = document.createElement('canvas').getContext('webgl2');
        setEnabled(Boolean(context));
        context?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch { setEnabled(false); }
    }
    configure();
    preference.addEventListener('change', configure);
    return () => preference.removeEventListener('change', configure);
  }, []);

  const active = enabled === true && !failed;
  const handleFailure = useCallback(() => setFailed(true), []);
  useEffect(() => {
    if (!active || !section.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      trigger: section.current, start: 'top top+=64', end: 'bottom bottom',
      onUpdate: ({ progress: value }) => { progress.current = value; setShot(shotAt(value)); },
      onRefresh: ({ progress: value }) => { progress.current = value; setShot(shotAt(value)); },
    });
    return () => trigger.kill();
  }, [active]);

  const portrait = enabled === false || failed || (active && showPortrait(shots[shot].start));
  return (
    <section ref={section} className={`${styles.opening} ${active ? styles.enhanced : ''}`} aria-label="Opening cinematic">
      <div className={styles.stage}>
        {active && <div className={styles.canvas} aria-hidden="true"><ProxyCanvas progress={progress} onFailure={handleFailure} /></div>}
        <div className={styles.hud}>
          <span className="eyebrow"><span lang="ja">序章</span> / {active ? shots[shot].label : 'Introduction'}</span>
          <a href="#worlds">Skip intro ↓</a>
        </div>
        <div className={styles.caption}>
          {portrait ? <><h1 className="display">ABITESH</h1><p className="editorial">The World Within.</p><p>One mind. Four worlds.</p></> : <><h1 className={styles.srOnly}>Abitesh — The World Within</h1><p className="eyebrow">{shot >= 8 ? '内なる世界 / THE INNER WORLD' : '横浜 / YOKOHAMA'}</p></>}
          {!active && <Link className="button" href="/#worlds">Explore worlds ↗</Link>}
        </div>
        <div className={styles.bottom}><span>{active ? 'Sakura-dori composition study · original proxy geometry' : 'Direct access · no WebGL required'}</span><Link href="/resume">Recruiter mode ↗</Link></div>
      </div>
    </section>
  );
}
