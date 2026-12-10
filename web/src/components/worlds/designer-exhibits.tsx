'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { DesignerImage } from './designer-image';
import { posterArtwork, apparelArtwork, type DesignerAssets } from './designer-assets';
import styles from './designer-exhibits.module.css';
import { BrandMark } from '@/components/branding/brand';
import '../world-fullscreen.css';
import { damp, posterPose, resist, settlePoster, travelIndex, releaseVelocity, settlePosition, posterSpacing } from './poster-motion';

// Replace these local, approved image paths when the owner supplies the artwork.
// Null means an original, explicitly labelled layout placeholder, not portfolio work.
type Artwork = { title: string; src: string | null; alt: string; background: string; ink: string; accent: string; description: string };
const placeholderPosters: readonly Artwork[] = [
  { title: 'Visual Rhythm', description: 'An exploration of movement, geometry and visual balance.', accent: '#f7f3ea', src: null, alt: 'Poster 01', background: '#d62937', ink: '#f7f3ea' },
  { title: 'Form & Type', description: 'Where typography meets expressive graphic composition.', accent: '#d62937', src: null, alt: 'Poster 02', background: '#f7f3ea', ink: '#171717' },
  { title: 'Ink Study', description: 'Bold contrasts and a restrained visual language.', accent: '#d62937', src: null, alt: 'Poster 03', background: '#171717', ink: '#f7f3ea' },
  { title: 'Negative Space', description: 'Exploring balance through simplicity and absence.', accent: '#f7f3ea', src: null, alt: 'Poster 04', background: '#b0aaa4', ink: '#171717' },
  { title: 'Print Study', description: 'An experiment in texture, print and graphic form.', accent: '#f7f3ea', src: null, alt: 'Poster 05', background: '#851f2c', ink: '#ffffff' },
];
const placeholderBook: Artwork = { ...placeholderPosters[0], title: 'The visual chapters', alt: 'Designer book cover' };
const placeholderShirts = [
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
const count = placeholderPosters.length;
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
  window.addEventListener('popstate', callback);
  return () => { window.removeEventListener('hashchange', callback); window.removeEventListener('popstate', callback); };
}

function PosterArt({ art, index, cover = false }: { art: Artwork; index: number; cover?: boolean }) {
  const fallback = <><span aria-hidden="true" className={`${styles.posterArt} ${styles['art' + index] ?? ''}`} style={{ '--art-paper': art.background, '--art-ink': art.ink } as CSSProperties}>
    <span className={styles.artTop}>THE VISUAL CHAPTERS <span>創造</span></span>
    <span className={styles.artShape}><i /><i /><i /></span>
    <strong>{index === 0 ? <>VISUAL<br />RHYTHM</> : index === 1 ? <>FORM<br />& TYPE</> : index === 2 ? <>INK<br />STUDY</> : index === 3 ? <>NEGATIVE<br />SPACE</> : <>PRINT<br />STUDY</>}</strong>
    <span className={styles.artFoot}>LAYOUT PLACEHOLDER <span>0{index + 1}</span></span>
  </span>{cover && <BrandMark mark="signature" variant="white" placement="book" />}</>;
  return art.src ? <DesignerImage src={art.src} alt={art.alt} eager={cover} className={styles.artImage} fallback={fallback} /> : fallback;
}

export function BookOpening({ children, coverSource }: { children: ReactNode; coverSource?: string }) {
  const bookCover = { ...placeholderBook, src: coverSource ?? null };
  const reduce = useReducedMotion();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => '');
  const hasHash = Boolean(hash);
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [phase, setPhase] = useState<'closed' | 'opening' | 'done'>('closed');
  const entranceStart = useRef<number | null>(null);
  const activation = useRef<number | null>(null);
  const requestedAnchor = useRef<string | null>(null);
  useEffect(() => {
    entranceStart.current = performance.now();
    return () => {
      if (activation.current !== null) window.clearTimeout(activation.current);
      activation.current = null;
    };
  }, []);
  function openBook() {
    if (activation.current !== null) return;
    const remaining = Math.max(0, 1600 - (performance.now() - (entranceStart.current ?? performance.now())));
    activation.current = window.setTimeout(() => setPhase('opening'), remaining);
  }
  const content = useRef<HTMLDivElement>(null);
  const active = !reduce && !hasHash && phase !== 'done';

  useEffect(() => {
    if (!hydrated || !hash || phase === 'done') return;
    const frame = requestAnimationFrame(() => {
      // A new chapter may have been requested while the gate was dismissing.
      if (window.location.hash !== hash) return;
      if (activation.current !== null) window.clearTimeout(activation.current);
      // Record the request before committing the gate dismissal. Its scroll
      // belongs to the resulting unlocked document, not the previous fixed body.
      requestedAnchor.current = hash;
      setPhase('done');
    });
    return () => cancelAnimationFrame(frame);
  }, [hydrated, hash, phase]);

  useLayoutEffect(() => {
    if (!hydrated || phase !== 'done' || !hash || requestedAnchor.current !== hash) return;
    let destination: HTMLElement | null = null;
    try { destination = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return; }
    const target = destination, body = content.current;
    if (!target || !body) return;
    requestedAnchor.current = null;
    // Initial fragment arrival must use the unlocked, committed layout. Late
    // fonts/viewport layout may move that anchor even after the URL is correct.
    let released = false, frame = 0, lastY = window.scrollY, lastDocumentTop = NaN;
    function align(initial = false) {
      if (released || window.location.hash !== hash || document.querySelector('[data-book-phase]')) return;
      const top = target!.getBoundingClientRect().top, documentTop = window.scrollY + top;
      // Once the initial landing is established, any independent document
      // movement owns the position, even without a wheel or pointer event
      // (assistive navigation, scrollbar changes, script-driven scrolling).
      // Native scroll anchoring can change Y while keeping the target aligned.
      if (!initial && Math.abs(window.scrollY - lastY) > 2 && Math.abs(top) > 2) {
        release();
        return;
      }
      if (initial || (Math.abs(documentTop - lastDocumentTop) > 1 && Math.abs(window.scrollY - lastY) <= 2)) {
        if (Math.abs(top) > 1) target!.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      lastY = window.scrollY;
      lastDocumentTop = lastY + target!.getBoundingClientRect().top;
      if (Math.abs(target!.getBoundingClientRect().top) <= 2) {
        body!.parentElement?.setAttribute('data-book-anchor', hash.slice(1));
      }
    }
    const afterLayout = () => {
      if (released || frame) return;
      // No forced follow-up landing: a visitor can scroll between frames.
      frame = requestAnimationFrame(() => { frame = 0; align(); });
    };
    const geometryChanged = () => align();
    const observer = new ResizeObserver(geometryChanged);
    observer.observe(body); observer.observe(target);
    const inputs = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'portfolio:chapter', 'popstate', 'hashchange'] as const;
    function release() {
      if (released) return;
      released = true; cancelAnimationFrame(frame); observer.disconnect();
      for (const event of inputs) window.removeEventListener(event, release);
      window.removeEventListener('scroll', geometryChanged);
      window.removeEventListener('pageshow', afterLayout); window.removeEventListener('load', afterLayout);
    }
    for (const event of inputs) window.addEventListener(event, release, { passive: true });
    window.addEventListener('scroll', geometryChanged, { passive: true });
    window.addEventListener('pageshow', afterLayout); window.addEventListener('load', afterLayout);
    align(true); afterLayout();
    void document.fonts?.ready.then(() => { if (!released) align(); });
    return release;
  }, [hydrated, phase, hash]);

  useEffect(() => {
    if (phase !== 'opening' || !active) return;
    const timer = window.setTimeout(() => setPhase('done'), 2250);
    return () => window.clearTimeout(timer);
  }, [phase, active]);

  useEffect(() => {
    if (phase !== 'done' || hasHash) return;
    const frame = requestAnimationFrame(() => content.current?.querySelector('h1')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [phase, hasHash]);

  return <div className={styles.bookHost} data-book-hydrated={hydrated ? 'true' : 'false'}>
    <noscript><style>{`.${styles.bookIntro}{display:none!important}html,body{overflow:auto!important;position:static!important}body>footer{visibility:visible!important}`}</style></noscript>
    <div ref={content} inert={active && hydrated} className={styles.bookContent}>{children}</div>
    {active && <section className={styles.bookIntro} data-book-phase={phase} aria-label="Designer book opening">
      <div className={styles.bookTexture} aria-hidden="true" />
      <div className={styles.bookHeading} aria-hidden="true">{['THE', 'DESIGNER'].map((word, i) => <span className={styles.bookWord} key={word}><span style={{ '--word-delay': `${.12 + i * .16}s` } as CSSProperties}>{word}</span></span>)}</div>
      <div className={styles.bookFrame} aria-hidden="true"><i /><i /><i /><i /><span>01 / THE VISUAL CHAPTERS</span><span>創造 / DESIGN</span></div>
      <button className={styles.bookButton} type="button" aria-label="Open the Designer book" disabled={!hydrated || phase === 'opening'} onClick={openBook}>
        <span className={styles.bookObject} aria-hidden="true">
          <span className={styles.bookShadow} />
          <span className={styles.spread}>
            <span className={styles.blankPage} />
            <span className={styles.bookLeaf}>
              <span className={styles.bookFront}><PosterArt art={bookCover} index={0} cover /></span>
              <span className={styles.bookBack} />
            </span>
          </span>
        </span>
      </button>
      <span className={styles.bookInstruction} aria-hidden="true">{phase === 'closed' ? 'Click anywhere to open' : 'Turning the page…'}<small>{bookCover.src ? 'The visual chapters' : 'Cover artwork pending'}</small></span>
    </section>}
  </div>;
}

export function PosterShowcase({ assets }: { assets: DesignerAssets }) {
  const posters = useMemo(() => placeholderPosters.map((art, i) => {
    const { id, ...details } = posterArtwork[i];
    return assets[id] ? { ...art, ...details, alt: details.title, src: assets[id].src } : art;
  }), [assets]);
  const reduce = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const position = useRef(0);
  const target = useRef(0);
  const current = useRef(0);
  const phase = useRef<'travelling' | 'settling' | 'arrived'>('arrived');
  const manual = useRef(false);
  const settleStart = useRef({ from: 0, at: 0 });
  const wakeFrame = useRef<() => void>(() => {});
  const beginTravel = useRef<() => void>(() => {});
  const startSettle = useRef<(next: number) => void>(() => {});
  const pointer = useRef({ x: 0, y: 0, hover: false });
  const drag = useRef<{ x: number; y: number; id: number; start: number; px: number; lastX: number; time: number; velocity: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const [index, setIndex] = useState(0);
  const last = count - 1;

  const geometry = useCallback(() => {
    const outer = section.current;
    const inner = stage.current;
    if (!outer || !inner) return null;
    const top = parseFloat(getComputedStyle(inner).top) || 0;
    const rect = outer.getBoundingClientRect();
    return { start: window.scrollY + rect.top - top, travel: Math.max(1, outer.offsetHeight - inner.offsetHeight), pinned: rect.top <= top + 2 && rect.bottom >= top + inner.offsetHeight - 2 };
  }, []);

  const select = useCallback((next: number) => {
    manual.current = true;
    startSettle.current(clamp(Math.round(next), 0, count - 1));
  }, []);

  useEffect(() => {
    const deck = cards.current;
    const viewport = stage.current;
    if (!deck || !viewport) return;
    if (reduce) manual.current = false;
    let frame = 0, time = 0, width = 1, step = 1;
    let cardWidths: number[] = [];
    let visible = true;
    let idleAt = Infinity;
    let expectedScroll: number | null = null;
    let nativeSettleY: number | null = null;
    let arrivalAt = 0;
    let leaveAt = 0;
    let backdropProgress = -1;
    let displayedBase = current.current;
    let arrivalUnderlay = current.current;
    function paintBackdrop(now: number) {
      const t = phase.current === 'arrived' ? (reduce ? 1 : clamp((now - arrivalAt) / 1200, 0, 1)) : 0;
      if (backdropProgress === t) return;
      backdropProgress = t;
      viewport!.style.setProperty('--circle-radius', `${100 * (1 - (1 - t) ** 3)}%`);
      viewport!.style.setProperty('--circle-opacity', String(t < .58 ? .9 - .18 * t / .58 : .72 * (1 - t) / .42));
      viewport!.style.setProperty('--gradient-opacity', String(clamp((t - .22) / .78, 0, 1)));
    }
    type MetadataPose = { titleY: number; titleOpacity: number; descriptionY: number; descriptionOpacity: number };
    let metadata: MetadataPose = { titleY: 0, titleOpacity: 1, descriptionY: 0, descriptionOpacity: 1 };
    let leaveFrom = { ...metadata };
    let metadataWritten = false;
    let lastScrollY = window.scrollY;
    let touchOrigin: { x: number; y: number } | null = null;
    function paintMetadata(next: MetadataPose) {
      // Sample the current pose when interrupted; the old title never flashes back in.
      for (const key of Object.keys(next) as (keyof MetadataPose)[]) {
        if (!metadataWritten || next[key] !== metadata[key]) viewport!.style.setProperty(`--${key}`, String(next[key]));
      }
      metadata = next;
      metadataWritten = true;
    }
    function beginLeaving() {
      if (phase.current !== 'arrived') return;
      leaveAt = performance.now();
      leaveFrom = { ...metadata };
    }
    function updateMetadata(now: number) {
      if (reduce) {
        const opacity = phase.current === 'arrived' ? 1 : 0;
        paintMetadata({ titleY: 0, titleOpacity: opacity, descriptionY: 0, descriptionOpacity: opacity });
        return;
      }
      if (phase.current === 'arrived') {
        const title = 1 - (1 - clamp((now - arrivalAt - 200) / 600, 0, 1)) ** 3;
        const description = 1 - (1 - clamp((now - arrivalAt - 450) / 450, 0, 1)) ** 3;
        paintMetadata({ titleY: 110 * (1 - title), titleOpacity: title, descriptionY: 110 * (1 - description), descriptionOpacity: description });
      } else {
        const title = clamp((now - leaveAt) / 300, 0, 1);
        const description = clamp((now - leaveAt) / 250, 0, 1);
        paintMetadata({ titleY: leaveFrom.titleY + (-110 - leaveFrom.titleY) * title, titleOpacity: leaveFrom.titleOpacity * (1 - title), descriptionY: leaveFrom.descriptionY + (-110 - leaveFrom.descriptionY) * description, descriptionOpacity: leaveFrom.descriptionOpacity * (1 - description) });
      }
    }
    const poses: ReturnType<typeof posterPose>[] = [];
    const last = count - 1;

    function measure() {
      cardWidths = buttons.current.map(button => button?.offsetWidth || 1);
      width = cardWidths[0] || 1;
      step = posterSpacing(deck!.querySelector<HTMLElement>('[data-poster-step]')?.offsetWidth || width * .85);
      // Widen only if the native adjacent faces need room for the existing hover pose.
      if (posters.some(art => art.src)) {
        step = Math.max(step, ...cardWidths.slice(1).map((w, i) => (w + cardWidths[i]) / 2 + 52));
      }
      viewport!.style.setProperty('--arrival-y', `${deck!.offsetTop + deck!.offsetHeight / 2}px`);
    }
    function setPhase(next: typeof phase.current) {
      phase.current = next;
      viewport!.dataset.posterState = next;
    }
    function travel() {
      nativeSettleY = null;
      idleAt = Infinity;
      beginLeaving();
      setPhase('travelling');
      viewport!.dataset.posterTransition = 'false';
      wake();
    }
    function settle(next: number, native = false) {
      nativeSettleY = native ? window.scrollY : null;
      idleAt = Infinity;
      target.current = clamp(Math.round(next), 0, last);
      viewport!.dataset.posterTarget = String(target.current);
      // A redundant selection at the committed centre must not restart its reveal.
      if (phase.current === 'arrived' && position.current === target.current) {
        manual.current = false;
        return;
      }
      beginLeaving();
      settleStart.current = { from: position.current, at: performance.now() };
      setPhase('settling');
      viewport!.dataset.posterTransition = 'false';
      wake();
    }
    function arrive(p: number, now: number, quiet = false) {
      position.current = target.current = p;
      current.current = p;
      const art = posters[p];
      // Retain the last visible travel colour until the new full-stage gradient
      // has covered it. In particular, backward arrivals must not flash the base.
      arrivalUnderlay = reduce || quiet ? p : displayedBase;
      viewport!.style.setProperty('--arrival-base', art.background);
      viewport!.style.setProperty('--arrival-accent', art.accent);
      viewport!.dataset.posterIndex = String(p);
      viewport!.dataset.posterTransition = String(!reduce && !quiet);
      arrivalAt = quiet ? now - 1200 : now;
      const immediate = reduce || quiet;
      paintMetadata({ titleY: immediate ? 0 : 110, titleOpacity: immediate ? 1 : 0, descriptionY: immediate ? 0 : 110, descriptionOpacity: immediate ? 1 : 0 });
      setIndex(p);
      setPhase('arrived');
      paintBackdrop(now);
      if ((manual.current || (nativeSettleY !== null && Math.abs(window.scrollY - nativeSettleY) <= 2)) && !reduce) {
        const g = geometry();
        // Sync only once, after arrival. Native scrolling never competes with drag frames.
        if (g?.pinned) {
          const y = g.start + g.travel * p / last;
          if (Math.abs(window.scrollY - y) > 1) {
            expectedScroll = y;
            window.scrollTo({ top: y, behavior: 'instant' });
          }
        }
      }
      // Focus/reflow scroll events already queued by the browser belong to this
      // completed selection, not a new scrolling gesture.
      lastScrollY = window.scrollY;
      nativeSettleY = null;
      manual.current = false;
    }
    function scrollPosition(initial = false) {
      if (reduce) return;
      const g = geometry();
      if (!g) return;
      const p = clamp((window.scrollY - g.start) / g.travel, 0, 1) * last;
      if (!g.pinned) {
        // Let the visitor leave naturally. Prepare the boundary without pulling the page back.
        manual.current = false;
        if (!drag.current?.moved && (position.current !== p || phase.current !== 'arrived')) {
          travel();
          position.current = target.current = p;
          if (!visible) arrive(Math.round(p), performance.now(), true);
          else idleAt = performance.now() + 190;
        }
        return;
      }
      if (initial && Math.abs(p - position.current) < .005 && phase.current === 'arrived') return;
      if (phase.current === 'arrived' && Math.abs(p - position.current) < .005) return;
      travel();
      target.current = p;
      idleAt = performance.now() + 190;
    }
    function interrupt() {
      // Reduced-motion mode is an ordinary document section: page scrolling
      // must never change or cancel a manually chosen poster.
      if (reduce) return;
      expectedScroll = null;
      if (!manual.current && !drag.current?.moved && nativeSettleY === null) return;
      if (drag.current?.moved) { swallowClick.current = true; drag.current = null; }
      manual.current = false;
      target.current = position.current;
      travel();
      idleAt = performance.now() + 190;
    }
    function onScroll() {
      const y = window.scrollY;
      if (expectedScroll !== null && Math.abs(y - expectedScroll) <= 2) { expectedScroll = null; lastScrollY = y; return; }
      expectedScroll = null;
      if (Math.abs(y - lastScrollY) < .5) return;
      lastScrollY = y;
      if (reduce) return;
      // A scroll event alone is not proof of visitor intent (focus, browser
      // reveal, resize and our own synchronization also generate it). Manual
      // selection owns the position until arrival or an explicit scroll input.
      if (manual.current || drag.current?.moved) {
        const rect = viewport!.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) return;
        interrupt(); // Do not pull a visitor back from outside the exhibition.
      }
      scrollPosition();
      wake();
    }
    function touchStart(event: TouchEvent) {
      const point = event.touches[0];
      touchOrigin = point ? { x: point.clientX, y: point.clientY } : null;
    }
    function touchMove(event: TouchEvent) {
      const point = event.touches[0];
      if (!point || !touchOrigin) return;
      const dx = Math.abs(point.clientX - touchOrigin.x);
      const dy = Math.abs(point.clientY - touchOrigin.y);
      if (dy > 12 && dy > dx) { touchOrigin = null; interrupt(); }
    }
    function scrollbarDown(event: PointerEvent) {
      // Native scrollbar dragging is scroll intent as well.
      if (event.clientX >= document.documentElement.clientWidth && event.target === document.documentElement) interrupt();
    }
    function chapter(event: Event) {
      interrupt();
      if ((event as CustomEvent<string>).detail === 'posters') {
        travel();
        arrive(0, performance.now());
      }
      wake();
    }
    function scrollKey(event: KeyboardEvent) {
      if (event.defaultPrevented || !['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' '].includes(event.key)) return;
      const element = event.target;
      if (element instanceof Element && (element.closest('input,select,textarea,[contenteditable]') || (event.key === ' ' && element.closest('button,a')))) return;
      interrupt();
    }
    function tick(now: number) {
      frame = 0;
      const dt = time ? Math.min(.05, (now - time) / 1000) : 1 / 60;
      time = now;
      // Native settling cannot reclaim a newer scroll, even when the browser
      // has not delivered its scroll event before this animation frame.
      if (nativeSettleY !== null && Math.abs(window.scrollY - nativeSettleY) > 2) scrollPosition();
      if (phase.current === 'travelling' && now >= idleAt && !drag.current?.moved) {
        const g = geometry();
        if (g?.pinned) { manual.current = false; settle(target.current, true); }
        else { manual.current = false; idleAt = Infinity; arrive(clamp(Math.round(target.current), 0, last), now, true); }
      }
      if (phase.current === 'settling') {
        const { from, at } = settleStart.current;
        const elapsed = reduce ? 650 : Math.max(0, now - at);
        position.current = settlePosition(from, target.current, elapsed);
        if (elapsed >= 650) arrive(target.current, now);
      } else if (phase.current === 'travelling') {
        // Immediate pointer response; only local parallax has its own damping.
        position.current = drag.current?.moved || reduce ? target.current : damp(position.current, target.current, 24, dt);
      }
      updateMetadata(now);
      paintBackdrop(now);
      const p = position.current;
      const candidate = clamp(Math.round(target.current), 0, last);
      if (previousButton.current) previousButton.current.disabled = candidate === 0;
      if (nextButton.current) nextButton.current.disabled = candidate === last;
      const coordinate = p.toFixed(3);
      if (viewport!.dataset.posterPosition !== coordinate) viewport!.dataset.posterPosition = coordinate;
      const baseIndex = phase.current === 'arrived'
        ? (reduce || now - arrivalAt >= 1200 ? current.current : arrivalUnderlay)
        : travelIndex(p, last);
      displayedBase = baseIndex;
      if (viewport!.dataset.travelIndex !== String(baseIndex)) {
        viewport!.dataset.travelIndex = String(baseIndex);
        viewport!.style.backgroundColor = posters[baseIndex].background;
      }
      const tone = posters[baseIndex].ink === '#171717' ? 'dark' : 'light';
      if (viewport!.dataset.navTone !== tone) viewport!.dataset.navTone = tone;
      if (phase.current === 'arrived' && now - arrivalAt >= 1200) viewport!.dataset.posterTransition = 'false';
      buttons.current.forEach((button, i) => {
        if (!button) return;
        const cardWidth = cardWidths[i] || width;
        const base = posterPose(i, p, cardWidth, step, 0, 0, false);
        const nextPose = posterPose(i, p, cardWidth, step, pointer.current.x, pointer.current.y, !reduce && pointer.current.hover);
        const old = poses[i];
        // Hold the local hover pose between press and release so the hit
        // target cannot move out from under a stationary click.
        const pressed = drag.current && !drag.current.moved;
        const local = pressed && old ? old : Object.fromEntries(Object.keys(base).map(key => {
          const k = key as keyof typeof base;
          return [k, reduce ? 0 : damp(old?.[k] ?? 0, nextPose[k] - base[k], 8 + i * .8, dt)];
        })) as typeof base;
        const pose = { ...base };
        (Object.keys(base) as (keyof typeof base)[]).forEach(k => { pose[k] += local[k]; });
        poses[i] = local;
        button.style.transform = `translate(-50%, -50%) translate3d(${pose.x}px,${pose.y}px,${pose.z}px) rotateX(${pose.rx}deg) rotateY(${pose.ry}deg) rotateZ(${pose.rz}deg) scale(${pose.scale})`;
        button.style.zIndex = String(1000 - Math.round(Math.abs(i - p) * 100));
      });
      if (!frame && ((!reduce && (visible || now - arrivalAt < 1200)) || phase.current !== 'arrived')) frame = requestAnimationFrame(tick);
    }
    function wake() { if (!frame) { time = 0; frame = requestAnimationFrame(tick); } }
    wakeFrame.current = wake;
    beginTravel.current = travel;
    startSettle.current = settle;
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      viewport.dataset.posterVisible = String(visible);
      if (visible) { if (!manual.current) scrollPosition(true); wake(); }
    });
    const resize = new ResizeObserver(() => { measure(); if (!manual.current) scrollPosition(true); wake(); });
    resize.observe(deck);
    observer.observe(viewport);
    arrivalAt = performance.now() - 1200;
    measure();
    if (reduce && phase.current !== 'arrived') { drag.current = null; settle(target.current); }
    else scrollPosition(true);
    wake();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', touchStart, { passive: true });
    window.addEventListener('touchmove', touchMove, { passive: true });
    window.addEventListener('pointerdown', scrollbarDown, { passive: true });
    window.addEventListener('portfolio:chapter', chapter);
    window.addEventListener('keydown', scrollKey);
    viewport.dataset.posterReady = 'true';
    return () => { delete viewport.dataset.posterReady; wakeFrame.current = beginTravel.current = () => {}; startSettle.current = () => {}; observer.disconnect(); resize.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('wheel', interrupt); window.removeEventListener('touchstart', touchStart); window.removeEventListener('touchmove', touchMove); window.removeEventListener('pointerdown', scrollbarDown); window.removeEventListener('portfolio:chapter', chapter); window.removeEventListener('keydown', scrollKey); };
  }, [reduce, geometry, posters]);

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      const element = event.target;
      const within = element instanceof Node && stage.current?.contains(element);
      if (reduce ? !within : !geometry()?.pinned) return;
      if (!within && element instanceof Element && element.closest('a,button,input,textarea,select,[contenteditable]')) return;
      event.preventDefault();
      const selected = clamp(Math.round(target.current) + (event.key === 'ArrowRight' ? 1 : -1), 0, count - 1);
      select(selected);
      if (element instanceof Node && cards.current?.contains(element)) buttons.current[selected]?.focus({ preventScroll: true });
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [reduce, geometry, select]);

  function endDrag(cancelled: boolean, timestamp: number) {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    swallowClick.current = true;
    const velocity = cancelled ? 0 : releaseVelocity(d.velocity, timestamp - d.time);
    position.current = target.current;
    select(settlePoster(target.current, velocity, last));
  }
  return <section ref={section} id="posters" className={styles.posterSection} aria-labelledby="poster-category">
    <div ref={stage} className={styles.posterStage} data-poster-index={index} data-poster-state="arrived" data-native-posters={posters.every(art => art.src) ? 'true' : undefined} data-nav-tone="light" style={{ '--arrival-base': posters[index].background, '--arrival-accent': posters[index].accent, backgroundColor: posters[0].background } as CSSProperties}>
      <div className={styles.arrivalGradient} data-poster-gradient aria-hidden="true" />
      <div className={styles.arrivalCircle} data-poster-circle aria-hidden="true" />
      <header className={styles.posterHeading}>
        <h2 id="poster-category">Posters &amp; visual communication</h2>
        <div className={styles.titleClip}>
          <h3 key={index} className={styles.posterTitle}>{posters[index].title}</h3>
        </div>
      </header>
      <div ref={cards} data-poster-deck className={styles.posterDeck}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          swallowClick.current = false;
          // A transformed neighbour can extend outside the viewport. Prevent
          // mouse focus from scrolling the document to its untransformed box.
          const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-poster-card]') : null;
          if (button && event.pointerType === 'mouse') {
            event.preventDefault();
            button.focus({ preventScroll: true });
          }
          drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId, start: position.current, px: Math.max(64, event.currentTarget.clientWidth / 5), lastX: event.clientX, time: event.timeStamp, velocity: 0, moved: false };
        }}
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          pointer.current = { x: event.clientX - box.x - box.width / 2, y: event.clientY - box.y - box.height / 2, hover: event.pointerType !== 'touch' };
          wakeFrame.current();
          const d = drag.current;
          if (!d || d.id !== event.pointerId) return;
          const dx = event.clientX - d.x;
          const dy = event.clientY - d.y;
          if (!d.moved && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return; }
          if (!d.moved && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy)) {
            d.moved = true;
            d.start = position.current;
            event.currentTarget.setPointerCapture(event.pointerId);
            beginTravel.current();
            manual.current = true;
          }
          if (!d.moved) return;
          const now = event.timeStamp;
          const seconds = Math.max(.008, (now - d.time) / 1000);
          const speed = -(event.clientX - d.lastX) / d.px / seconds;
          d.velocity = d.lastX === d.x ? speed : d.velocity * .25 + speed * .75;
          d.lastX = event.clientX; d.time = now;
          const raw = d.start - dx / d.px;
          target.current = reduce ? clamp(raw, 0, last) : resist(raw, last);
          wakeFrame.current();
        }}
        onPointerUp={event => { if (drag.current?.id === event.pointerId) endDrag(false, event.timeStamp); }}
        onPointerCancel={event => { if (drag.current?.id === event.pointerId) endDrag(true, event.timeStamp); }}
        onLostPointerCapture={event => {
          // A touch starts with implicit capture on the artwork child. Moving
          // capture to this deck emits a bubbling lostpointercapture from that
          // child; it is not a cancellation of the ongoing deck gesture.
          if (event.target === event.currentTarget && drag.current?.id === event.pointerId) endDrag(true, event.timeStamp);
        }}
        onPointerLeave={event => { pointer.current.hover = false; if (event.pointerType === 'mouse' && !drag.current?.moved) drag.current = null; wakeFrame.current(); }}
        onClickCapture={event => { if (swallowClick.current && event.detail > 0) { swallowClick.current = false; event.preventDefault(); event.stopPropagation(); } }}>
        <span data-poster-step className={styles.stepProbe} aria-hidden="true" />
        {posters.map((art, i) => <button ref={node => { buttons.current[i] = node; }} type="button" key={art.title} className={styles.posterCard} aria-label={`Select Poster 0${i + 1}: ${art.title}`} aria-pressed={i === index} tabIndex={i === index ? 0 : -1} data-poster-card={i} data-native-poster={art.src ? 'true' : undefined} data-current={i === index} onClick={() => select(i)} style={{ '--offset': i, '--distance': i, '--angle': `${i * -13}deg`, '--order': count - i, '--float-delay': `${i * -.63}s`, ...(art.src ? { '--poster-ratio': posterArtwork[i].sourceWidth / posterArtwork[i].sourceHeight, '--poster-edge': posterArtwork[i].edge } : {}) } as CSSProperties}>
          <span className={styles.posterFloat}><PosterArt art={art} index={i} /></span>
        </button>)}
      </div>
      <div className={styles.descriptionClip}>
        <p key={index}>{posters[index].description}</p>
        <span className={styles.visuallyHidden}>{posters[index].src ? '' : 'Layout placeholder; artwork pending.'}</span>
      </div>
      <footer className={styles.posterControls} onMouseDown={event => {
        const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button') : null;
        if (button && event.button === 0) { event.preventDefault(); button.focus({ preventScroll: true }); }
      }}>
        <button ref={previousButton} type="button" aria-label="Previous poster" disabled={index === 0} onClick={() => select(Math.round(target.current) - 1)}>←</button>
        <span className={styles.visuallyHidden} aria-live="polite">{posters[index].title}, {index + 1} of {count}</span>
        <button ref={nextButton} type="button" aria-label="Next poster" disabled={index === last} onClick={() => select(Math.round(target.current) + 1)}>→</button>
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

function ShirtArt({ shirt }: { shirt: (typeof placeholderShirts)[number] }) {
  const gradient = useId();
  const fallback = <svg viewBox="0 0 260 300" aria-hidden="true" className={styles.shirtSvg}>
    <defs><linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0"><stop stopColor="#000" stopOpacity=".2"/><stop offset=".28" stopColor="#fff" stopOpacity=".08"/><stop offset=".65" stopColor="#000" stopOpacity=".025"/><stop offset="1" stopColor="#000" stopOpacity=".22"/></linearGradient></defs>
    <path d="M92 31 62 42 15 82 43 134 72 114 65 270 Q130 282 195 270 L188 114 217 134 245 82 198 42 168 31 Q130 67 92 31Z" fill={shirt.color} stroke="#171717" strokeOpacity=".32" strokeWidth="1.2"/>
    <path d="M92 31 Q130 83 168 31 M72 114 82 80 M188 114 178 80 M66 263 Q130 276 194 263" fill="none" stroke="#171717" strokeOpacity=".22" strokeWidth="2"/>
    <path d="M92 31 62 42 15 82 43 134 72 114 65 270 Q130 282 195 270 L188 114 217 134 245 82 198 42 168 31 Q130 67 92 31Z" fill={`url(#${gradient})`}/>
    <circle cx="130" cy="138" r="28" fill="none" stroke={shirt.print} strokeWidth="2"/><path d="M110 158 150 118 M107 136H153 M130 114V162" stroke={shirt.print} strokeWidth="2"/><text x="130" y="183" textAnchor="middle" fontSize="9" letterSpacing="2" fill={shirt.print}>PRINT STUDY</text>
  </svg>;
  return shirt.src ? <span className={styles.shirtImageWrap}><DesignerImage src={shirt.src} alt={shirt.title} className={styles.shirtImage} fallback={<span>Artwork unavailable</span>} /></span> : fallback;
}

export function ShirtShowcase({ assets }: { assets: DesignerAssets }) {
  const shirts = placeholderShirts.map((shirt, i) => {
    const { id, title } = apparelArtwork[i];
    return assets[id] ? { ...shirt, title, src: assets[id].src } : shirt;
  });
  const [paused, setPaused] = useState(false);
  const sides = [[0, 1, 3, 4], [5, 6, 7, 8]] as const;
  return <section id="identity" className={styles.shirtShowcase} aria-labelledby="shirt-title" data-shirts-paused={paused} data-nav-tone="light">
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
