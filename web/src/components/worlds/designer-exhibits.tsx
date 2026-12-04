'use client';

import Image from 'next/image';
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import styles from './designer-exhibits.module.css';

// Replace these local, approved image paths when the owner supplies the artwork.
// Null means an original, explicitly labelled layout placeholder, not portfolio work.
type Artwork = { title: string; src: string | null; alt: string; background: string; ink: string };
const posters: readonly Artwork[] = [
  { title: 'Poster 01', src: null, alt: 'Poster 01', background: '#d62937', ink: '#f7f3ea' },
  { title: 'Poster 02', src: null, alt: 'Poster 02', background: '#f7f3ea', ink: '#171717' },
  { title: 'Poster 03', src: null, alt: 'Poster 03', background: '#171717', ink: '#f7f3ea' },
  { title: 'Poster 04', src: null, alt: 'Poster 04', background: '#b0aaa4', ink: '#171717' },
  { title: 'Poster 05', src: null, alt: 'Poster 05', background: '#851f2c', ink: '#ffffff' },
];
const bookCover: Artwork = { ...posters[0], title: 'The visual chapters', alt: 'Designer book cover' };
const shirts = [
  { title: 'T-shirt 01', src: null as string | null, color: '#e8e3d9', print: '#171717' },
  { title: 'T-shirt 02', src: null as string | null, color: '#292929', print: '#f7f3ea' },
  { title: 'T-shirt 03', src: null as string | null, color: '#d62937', print: '#f7f3ea' },
  { title: 'T-shirt 04', src: null as string | null, color: '#b0aaa4', print: '#171717' },
  { title: 'T-shirt 05', src: null as string | null, color: '#f7f3ea', print: '#d62937' },
  { title: 'T-shirt 06', src: null as string | null, color: '#851f2c', print: '#f7f3ea' },
  { title: 'T-shirt 07', src: null as string | null, color: '#74716e', print: '#171717' },
  { title: 'T-shirt 08', src: null as string | null, color: '#d9c4b5', print: '#851f2c' },
  { title: 'T-shirt 09', src: null as string | null, color: '#171717', print: '#d62937' },
];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const count = posters.length;
const motionQuery = '(prefers-reduced-motion: reduce)';
function subscribeMotion(callback: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
}
function subscribeHydration() { return () => {}; }
function subscribeHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function PosterArt({ art, index }: { art: Artwork; index: number }) {
  if (art.src) return <Image src={art.src} alt={art.alt} fill sizes="(max-width: 700px) 58vw, 32vw" className={styles.artImage} />;
  return <span aria-hidden="true" className={`${styles.posterArt} ${styles['art' + index] ?? ''}`} style={{ '--art-paper': art.background, '--art-ink': art.ink } as CSSProperties}>
    <span className={styles.artTop}>THE VISUAL CHAPTERS <span>創造</span></span>
    <span className={styles.artShape}><i /><i /><i /></span>
    <strong>{index === 0 ? <>VISUAL<br />RHYTHM</> : index === 1 ? <>FORM<br />& TYPE</> : index === 2 ? <>INK<br />STUDY</> : index === 3 ? <>NEGATIVE<br />SPACE</> : <>PRINT<br />STUDY</>}</strong>
    <span className={styles.artFoot}>LAYOUT PLACEHOLDER <span>0{index + 1}</span></span>
  </span>;
}

export function BookOpening({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const hasHash = useSyncExternalStore(subscribeHash, () => Boolean(window.location.hash), () => false);
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [phase, setPhase] = useState<'closed' | 'opening' | 'done'>('closed');
  const content = useRef<HTMLDivElement>(null);
  const active = !reduce && !hasHash && phase !== 'done';

  useEffect(() => {
    if (!hydrated || !hasHash || phase === 'done') return;
    const frame = requestAnimationFrame(() => {
      const id = window.location.hash.slice(1);
      try { document.getElementById(decodeURIComponent(id))?.scrollIntoView({ block: 'start' }); } catch { /* Ignore a malformed hash. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [hydrated, hasHash, phase]);

  useEffect(() => {
    if (phase !== 'opening' || !active) return;
    const timer = window.setTimeout(() => {
      setPhase('done');
      requestAnimationFrame(() => content.current?.querySelector('h1')?.focus({ preventScroll: true }));
    }, 2250);
    return () => window.clearTimeout(timer);
  }, [phase, active]);

  return <div className={styles.bookHost}>
    <noscript><style>{`.${styles.bookIntro}{display:none!important}html,body{overflow:auto!important;position:static!important}body>footer{visibility:visible!important}`}</style></noscript>
    <div ref={content} inert={active && hydrated} className={styles.bookContent}>{children}</div>
    {active && <section className={styles.bookIntro} data-book-phase={phase} aria-label="Designer book opening">
      <div className={styles.bookTexture} aria-hidden="true" />
      <div className={styles.bookHeading} aria-hidden="true">THE DESIGNER</div>
      <div className={styles.bookFrame} aria-hidden="true"><span>01 / THE VISUAL CHAPTERS</span><span>創造 / DESIGN</span></div>
      <button className={styles.bookButton} type="button" aria-label="Open the Designer book" disabled={phase === 'opening'} onClick={() => setPhase('opening')}>
        <span className={styles.bookObject} aria-hidden="true">
          <span className={styles.spread}>
            <span className={styles.blankPage} />
            <span className={styles.bookLeaf}>
              <span className={styles.bookFront}><PosterArt art={bookCover} index={0} /></span>
              <span className={styles.bookBack} />
            </span>
          </span>
        </span>
      </button>
      <span className={styles.bookInstruction} aria-hidden="true">{phase === 'closed' ? 'Click anywhere to open' : 'Turning the page…'}<small>{bookCover.src ? 'The visual chapters' : 'Cover artwork pending'}</small></span>
    </section>}
  </div>;
}

export function PosterShowcase() {
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  const current = useRef(0);
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const [index, setIndex] = useState(0);

  const update = useCallback((next: number) => {
    const selected = clamp(next, 0, count - 1);
    current.current = selected;
    setIndex(selected);
  }, []);
  const geometry = useCallback(() => {
    const outer = section.current;
    const inner = stage.current;
    if (!outer || !inner) return null;
    const top = parseFloat(getComputedStyle(inner).top) || 0;
    const rect = outer.getBoundingClientRect();
    const travel = Math.max(1, outer.offsetHeight - inner.offsetHeight);
    return { start: window.scrollY + rect.top - top, travel, pinned: rect.top <= top + 2 && rect.bottom >= top + inner.offsetHeight - 2 };
  }, []);
  function select(next: number) {
    const selected = clamp(next, 0, count - 1);
    update(selected);
    const g = geometry();
    if (!reduce && g && g.pinned) window.scrollTo({ top: g.start + g.travel * (selected + .5) / count, behavior: 'auto' });
  }
  useEffect(() => {
    const outer = section.current;
    if (!outer || reduce) return;
    let frame = 0;
    function sync() {
      frame = 0;
      const g = geometry();
      if (g) update(Math.floor(clamp((window.scrollY - g.start) / g.travel, 0, 1) * count));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(sync); }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => { window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); cancelAnimationFrame(frame); };
  }, [reduce, geometry, update]);
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      const target = event.target;
      const within = target instanceof Node && stage.current?.contains(target);
      if (reduce ? !within : !geometry()?.pinned) return;
      if (!within && target instanceof Element && target.closest('a,button,input,textarea,select,[contenteditable]')) return;
      event.preventDefault();
      const selected = clamp(current.current + (event.key === 'ArrowRight' ? 1 : -1), 0, count - 1);
      update(selected);
      const g = geometry();
      if (!reduce && g?.pinned) window.scrollTo({ top: g.start + g.travel * (selected + .5) / count, behavior: 'auto' });
      if (target instanceof Element && cards.current?.contains(target)) {
        requestAnimationFrame(() => cards.current?.querySelectorAll<HTMLButtonElement>('button')[selected]?.focus({ preventScroll: true }));
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [reduce, geometry, update]);

  return <section ref={section} id="posters" className={styles.posterSection} aria-labelledby="poster-title">
    <div ref={stage} className={styles.posterStage} data-poster-index={index}>
      {posters.map((art, i) => <div key={art.title} className={styles.posterBackdrop} aria-hidden="true" data-current={i === index} style={{ backgroundColor: art.background, '--halo': i === 1 || i === 3 ? '#d62937' : '#f7f3ea' } as CSSProperties} />)}
      <header className={styles.posterHeading}>
        <p>02 / SELECTED WORK</p><h2 id="poster-title" className={styles.posterTitle}>Posters &amp; visual communication</h2>
      </header>
      <div ref={cards} className={styles.posterDeck}
        onPointerDown={event => { if (!event.isPrimary || event.button !== 0) return; swallowClick.current = false; drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false }; }}
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          if (!reduce) {
            event.currentTarget.style.setProperty('--tilt-x', `${(event.clientY - box.y - box.height / 2) / box.height * -34}deg`);
            event.currentTarget.style.setProperty('--tilt-y', `${(event.clientX - box.x - box.width / 2) / box.width * 42}deg`);
            event.currentTarget.style.setProperty('--pointer-x', `${clamp((event.clientX - box.x - box.width / 2) / box.width * 54, -27, 27)}px`);
            event.currentTarget.style.setProperty('--pointer-y', `${clamp((event.clientY - box.y - box.height / 2) / box.height * 38, -19, 19)}px`);
          }
          const d = drag.current;
          if (!d || d.id !== event.pointerId) return;
          const dx = event.clientX - d.x;
          if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(event.clientY - d.y)) {
            if (!d.moved) event.currentTarget.setPointerCapture(event.pointerId);
            d.moved = true;
            if (!reduce) event.currentTarget.style.setProperty('--drag-x', `${clamp(dx, -100, 100)}px`);
          }
        }}
        onPointerUp={event => {
          const d = drag.current; drag.current = null;
          event.currentTarget.style.removeProperty('--drag-x');
          if (!d || !d.moved) return;
          swallowClick.current = true;
          const dx = event.clientX - d.x;
          if (Math.abs(dx) > 32) select(current.current + (dx < 0 ? 1 : -1));
        }}
        onPointerCancel={() => { drag.current = null; cards.current?.style.removeProperty('--drag-x'); }}
        onPointerLeave={event => { event.currentTarget.style.removeProperty('--tilt-x'); event.currentTarget.style.removeProperty('--tilt-y'); event.currentTarget.style.removeProperty('--pointer-x'); event.currentTarget.style.removeProperty('--pointer-y'); if (!drag.current?.moved) drag.current = null; }}
        onClickCapture={event => { if (swallowClick.current && event.detail > 0) { swallowClick.current = false; event.preventDefault(); event.stopPropagation(); } }}>
        {posters.map((art, i) => {
          const delta = i - index;
          return <button type="button" key={art.title} className={styles.posterCard} aria-label={`Select ${art.title}`} aria-pressed={i === index} tabIndex={i === index ? 0 : -1} data-current={i === index} onClick={() => select(i)} style={{ '--offset': delta, '--distance': Math.abs(delta), '--angle': `${delta * -13}deg`, '--order': count - Math.abs(delta), '--float-delay': `${i * -.63}s` } as CSSProperties}>
            <span className={styles.posterFloat}><PosterArt art={art} index={i} /></span>
          </button>;
        })}
      </div>
      <footer className={styles.posterControls}>
        <button type="button" aria-label="Previous poster" disabled={index === 0} onClick={() => select(index - 1)}>←</button>
        <span className={styles.visuallyHidden} aria-live="polite">{posters[index].title}, {index + 1} of {count}</span>
        <button type="button" aria-label="Next poster" disabled={index === count - 1} onClick={() => select(index + 1)}>→</button>
      </footer>
    </div>
  </section>;
}

export function InterfacePreview() {
  return <div className={styles.interfacePreview}>
    <p>Coming in the future</p>
    <ul>{['Sneak-Peek application', 'Sneak-Peek website', 'The World Within — portfolio'].map(name => <li key={name}><strong>{name}</strong><span>Case study pending</span></li>)}</ul>
  </div>;
}

function ShirtArt({ shirt }: { shirt: (typeof shirts)[number] }) {
  const gradient = useId();
  if (shirt.src) return <span className={styles.shirtImageWrap}><Image src={shirt.src} alt={shirt.title} fill sizes="(max-width: 700px) 60vw, 28vw" className={styles.shirtImage} /></span>;
  return <svg viewBox="0 0 260 300" aria-hidden="true" className={styles.shirtSvg}>
    <defs><linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0"><stop stopColor="#000" stopOpacity=".2"/><stop offset=".28" stopColor="#fff" stopOpacity=".08"/><stop offset=".65" stopColor="#000" stopOpacity=".025"/><stop offset="1" stopColor="#000" stopOpacity=".22"/></linearGradient></defs>
    <path d="M92 31 62 42 15 82 43 134 72 114 65 270 Q130 282 195 270 L188 114 217 134 245 82 198 42 168 31 Q130 67 92 31Z" fill={shirt.color} stroke="#171717" strokeOpacity=".32" strokeWidth="1.2"/>
    <path d="M92 31 Q130 83 168 31 M72 114 82 80 M188 114 178 80 M66 263 Q130 276 194 263" fill="none" stroke="#171717" strokeOpacity=".22" strokeWidth="2"/>
    <path d="M92 31 62 42 15 82 43 134 72 114 65 270 Q130 282 195 270 L188 114 217 134 245 82 198 42 168 31 Q130 67 92 31Z" fill={`url(#${gradient})`}/>
    <circle cx="130" cy="138" r="28" fill="none" stroke={shirt.print} strokeWidth="2"/><path d="M110 158 150 118 M107 136H153 M130 114V162" stroke={shirt.print} strokeWidth="2"/><text x="130" y="183" textAnchor="middle" fontSize="9" letterSpacing="2" fill={shirt.print}>PRINT STUDY</text>
  </svg>;
}

export function ShirtShowcase() {
  const [paused, setPaused] = useState(false);
  const sides = [[0, 1, 3, 4], [5, 6, 7, 8]] as const;
  return <section id="identity" className={styles.shirtShowcase} aria-labelledby="shirt-title" data-shirts-paused={paused}>
    <header className={styles.shirtHeading}>
      <p>04 / APPAREL &amp; IDENTITY</p>
      <h2 id="shirt-title">Branding &amp; visual identity</h2>
      <p>Design that carries beyond the page.</p>
    </header>
    <div className={styles.shirtDeck} aria-label="Apparel mockup collection">
      {sides.map((items, side) => items.map((item, slot) => <div key={shirts[item].title} className={`${styles.shirtCard} ${styles.shirtSide}`} role="img" aria-label={shirts[item].title + (shirts[item].src ? ' mockup' : ' layout placeholder')} data-shirt-slot={slot + 1} data-shirt-side={side === 0 ? 'left' : 'right'} style={{ '--side': side === 0 ? -1 : 1, '--slot': slot + 1, '--cycle-delay': `${-slot * 3}s` } as CSSProperties}>
        <ShirtArt shirt={shirts[item]} />
      </div>))}
      <div className={`${styles.shirtCard} ${styles.shirtCentre}`} role="img" aria-label={shirts[2].title + (shirts[2].src ? ' mockup' : ' layout placeholder')} data-shirt-centre>
        <ShirtArt shirt={shirts[2]} />
      </div>
    </div>
    <footer className={styles.shirtDescription}>
      <strong>APPAREL / PRINT DESIGN</strong>
      <p>{shirts.every(shirt => shirt.src) ? 'Selected apparel and visual identity designs.' : 'Apparel mockup studies for the exhibition layout. Approved brand designs will replace these placeholders.'}</p>
      <button type="button" className={styles.motionControl} onClick={() => setPaused(value => !value)}>{paused ? 'Resume motion' : 'Pause motion'}</button>
    </footer>
  </section>;
}
