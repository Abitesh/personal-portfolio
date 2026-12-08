'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { profile, worlds } from '@/content/portfolio';
import { chapters, hubOrbitStart, hubStart, mindFrame, portrait, spiral, unit } from './cinematic';
import { readEntry, readSessionEntry, type HubEntry } from './hub-navigation';
import { homepageNavigationEvent, isOrdinaryLinkClick, landHomepageDestination, matchesHomepageDestination, navigateHomepage, takeHomepageNavigation, type HomepageDestination } from './homepage-navigation';
import styles from './opening.module.css';
import { AnimatedBrand, brandingEnabled } from '@/components/branding/brand';
import brandStyles from '@/components/branding/brand.module.css';
import './homepage-navigation.css';

const CinematicCanvas = dynamic(() => import('./cinematic-canvas'), { ssr: false });
const reviewEnabled = process.env.NEXT_PUBLIC_DAY3_REVIEW === '1';
type PreviewState = 'idle' | 'loading' | 'ready' | 'fallback';

export function OpeningExperience() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const selected = useRef(-1);
  const projectedLinks = useRef<(HTMLAnchorElement | null)[]>([]);
  const restore = useRef<HubEntry | null>(null);
  const destination = useRef<HomepageDestination | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const hubRegion = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<number | null>(null);
  const [state, setState] = useState<PreviewState>('idle');
  const [failure, setFailure] = useState('');
  const [chapter, setChapter] = useState(0);
  const [highlight, setHighlight] = useState<number | null>(null);
  const active = state === 'loading' || state === 'ready';
  const [debug, setDebug] = useState(false);
  const retry = () => { setFailure(''); setState('loading'); };
  const onReady = useCallback(() => setState('ready'), []);
  const onFailure = useCallback((message: string) => {
    setFailure(message);
    setState('fallback');
  }, []);

  useEffect(() => {
    destination.current ??= takeHomepageNavigation() ?? (window.location.hash === '#worlds' ? 'worlds' : null);
    if (!reviewEnabled || window.location.hostname !== '127.0.0.1') return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function configure() {
      setDebug(new URLSearchParams(location.search).get('day3debug') === '1');
      setState(preference.matches ? 'fallback' : 'loading');
      setFailure('');
    }
    try {
      if (destination.current) {
        restore.current = null;
      } else if (window.location.hash === '#spiral') {
        restore.current = readSessionEntry();
      } else if (!window.location.hash) {
        restore.current = readEntry(history.state?.day3Hub);
      }
    } catch { restore.current = null; }
    configure();
    preference.addEventListener('change', configure);
    return () => preference.removeEventListener('change', configure);
  }, []);

  // The opening already uses CSS sticky positioning. Derive its progress from
  // that same geometry, including the initial frame and explicit scroll jumps.
  // This avoids a second asynchronous scroll owner and stale trigger measurements.
  const geometry = useCallback(() => {
    const opening = section.current;
    const viewport = stage.current;
    if (!opening || !viewport) return null;
    const bounds = opening.getBoundingClientRect();
    return { top: window.scrollY + bounds.top, travel: Math.max(0, bounds.height - viewport.getBoundingClientRect().height) };
  }, []);

  const syncProgress = useCallback(() => {
    const bounds = geometry();
    if (!bounds || !section.current) return;
    const value = bounds.travel > 0 ? unit((window.scrollY - bounds.top) / bounds.travel) : 0;
    progress.current = value;
    section.current.dataset.cinematicProgress = String(value);
    const mind = mindFrame(value);
    section.current.style.setProperty('--portrait-ink', String(mind.title));
    section.current.dataset.controlTone = mind.sky >= .56 ? 'dark' : 'light';
    const index = chapters.findLastIndex(item => value + .00025 >= item.start);
    setChapter(Math.max(0, index));
    if (value < hubStart) { setHighlight(null); selected.current = -1; }
  }, [geometry]);

  const scrubTo = useCallback((value: number) => {
    const bounds = geometry();
    if (!bounds) return;
    window.scrollTo({ top: bounds.top + bounds.travel * unit(value), behavior: 'instant' });
    syncProgress();
  }, [geometry, syncProgress]);

  useEffect(() => {
    const opening = section.current;
    const viewport = stage.current;
    if (!active || !opening || !viewport) return;
    // Publish zero as well as every subsequent scroll position. Observe both
    // sizes because mobile viewport changes alter the sticky travel distance.
    syncProgress();
    const observer = new ResizeObserver(syncProgress);
    observer.observe(opening);
    observer.observe(viewport);
    window.addEventListener('scroll', syncProgress, { passive: true });
    window.addEventListener('resize', syncProgress);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', syncProgress);
      window.removeEventListener('resize', syncProgress);
    };
  }, [active, syncProgress]);

  useEffect(() => {
    const opening = section.current;
    if (!opening) return;
    let frame = 0;
    const layoutSettled = state === 'ready' || state === 'fallback' ||
      !reviewEnabled || window.location.hostname !== '127.0.0.1';
    function land() {
      frame = 0;
      const requested = destination.current;
      if (!requested) return;
      if (!matchesHomepageDestination(requested, window.location)) { destination.current = null; return; }
      if (!landHomepageDestination(requested)) return;
      if (requested === 'home') {
        progress.current = 0;
        selected.current = -1;
        restoreFocus.current = null;
        window.clearTimeout(hoverTimer.current);
        setChapter(0);
        setHighlight(null);
      }
      syncProgress();
      // Loading can expand or collapse the opening. Re-land only until its
      // actual state is resolved, never after the visitor takes control.
      if (layoutSettled) destination.current = null;
    }
    function schedule() {
      if (destination.current && !frame) frame = requestAnimationFrame(land);
    }
    function cancel() {
      destination.current = null;
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function explicit() {
      const requested = takeHomepageNavigation();
      if (!requested) return;
      cancel();
      restore.current = null;
      restoreFocus.current = null;
      destination.current = requested;
      schedule();
    }
    function historyChanged() {
      cancel();
      // History owns its own restoration; never treat a Back/Forward as Home.
      // A Worlds history entry still needs exact anchor alignment, even when
      // the native history/hash scroll happens after popstate.
      restore.current = !layoutSettled && !window.location.hash ? readEntry(history.state?.day3Hub) : null;
      if (window.location.hash === '#worlds') {
        destination.current = 'worlds';
        schedule();
      }
    }
    function hashChanged() {
      if (destination.current && !matchesHomepageDestination(destination.current, window.location)) cancel();
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(opening);
    const inputs = ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const;
    for (const event of inputs) window.addEventListener(event, cancel, { passive: true });
    window.addEventListener(homepageNavigationEvent, explicit);
    window.addEventListener('popstate', historyChanged);
    window.addEventListener('hashchange', hashChanged);
    opening.dataset.homepageNavigationReady = 'true';
    schedule();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      for (const event of inputs) window.removeEventListener(event, cancel);
      window.removeEventListener(homepageNavigationEvent, explicit);
      window.removeEventListener('popstate', historyChanged);
      window.removeEventListener('hashchange', hashChanged);
      delete opening.dataset.homepageNavigationReady;
    };
  }, [state, syncProgress]);

  useEffect(() => {
    if (!active && window.location.hash === '#spiral') {
      document.getElementById('worlds')?.scrollIntoView();
    }
    if (state !== 'ready') return;
    const frame = requestAnimationFrame(() => {
      if (destination.current || (window.location.hash && window.location.hash !== '#spiral')) return;
      syncProgress();
      const entry = restore.current;
      const explicit = window.location.hash === '#spiral';
      if (!entry && !explicit) return;
      restore.current = null;
      if (explicit) {
        history.replaceState({ ...history.state, day3Hub: entry }, '', '/');
      }
      scrubTo(entry?.progress ?? hubStart);
      if (entry) {
        const index = worlds.findIndex(world => world.slug === entry.role);
        selected.current = index;
        setHighlight(index);
        restoreFocus.current = index;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [active, scrubTo, state, syncProgress]);

  useEffect(() => {
    return () => window.clearTimeout(hoverTimer.current);
  }, []);

  function select(index: number | null) {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = undefined;
    selected.current = index ?? -1;
    setHighlight(index);
  }

  function closePreviewSoon() {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => select(null), 320);
  }

  function openWorlds(event: MouseEvent<HTMLAnchorElement>) {
    if (!isOrdinaryLinkClick(event)) return;
    event.preventDefault();
    // This control lives on the homepage; native href remains the no-JS fallback.
    navigateHomepage('worlds', href => window.location.assign(href));
  }

  function selectStop(index: number) {
    const i = Math.max(0, Math.min(worlds.length - 1, index));
    const t = (spiral.roles[i] - spiral.roles[0]) / (spiral.roles[3] - spiral.roles[0]);
    scrubTo(hubOrbitStart + (1 - hubOrbitStart) * t);
    select(i);
  }

  const phase = chapters[chapter];
  const hub = state === 'ready' && phase.start >= hubStart;
  useEffect(() => {
    if (!hub || restoreFocus.current === null) return;
    restoreFocus.current = null;
    hubRegion.current?.focus({ preventScroll: true });
  }, [hub]);
  const portraitVisible = !active || (state === 'ready' && phase.start >= portrait && phase.start < .73);
  const role = highlight === null ? null : worlds[highlight];
  return (
    <section ref={section} className={`${styles.opening} ${active ? styles.enhanced : ''}`}
      aria-label="Opening cinematic" data-nav-tone="dark" data-cinematic-state={state} data-cinematic-chapter={phase.name}>
      <div ref={stage} className={styles.stage} onPointerMove={event => {
        // Label relocation can fire pointerleave with an unchanged pointer.
        // Only actual mouse movement away from the role should dismiss a preview.
        if (!hub || event.pointerType !== 'mouse' || (!event.movementX && !event.movementY) || selected.current < 0 ||
            hubRegion.current?.contains(document.activeElement)) return;
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest('[data-role-preview], [data-hub-marker]')) {
          window.clearTimeout(hoverTimer.current);
          hoverTimer.current = undefined;
        } else if (hoverTimer.current === undefined) closePreviewSoon();
      }}>
        {active && <CinematicCanvas progress={progress} selected={selected} links={projectedLinks}
          onReady={onReady} onFailure={onFailure} />}
        <div className={styles.hud}>
          <a href="#worlds" onClick={openWorlds} data-hub-obstacle>Skip intro</a>
        </div>
        {state === 'loading' && (brandingEnabled ? <div className={brandStyles.loaderOverlay} role="status" aria-label="Loading the private city preview"><AnimatedBrand mark="clover" placement="loader" /></div> : <p role="status" className={styles.loading}>Loading the private city preview…</p>)}
        {portraitVisible ? (
          <div className={styles.caption}>
            {!active && <p className="eyebrow">One mind. Four worlds.</p>}
            <h1 className="display">ABITESH</h1>
            <p className="editorial">{profile.title}</p>
            <p className={styles.bio}><strong>{profile.name}</strong> · B.Tech Computer Science and Engineering at NIT Rourkela · Class of 2028</p>
            {!active && <a className="button" href="#worlds" onClick={openWorlds}>Explore worlds ↗</a>}
          </div>
        ) : <h1 className={styles.srOnly}>{profile.displayName} — {profile.title}</h1>}
        {hub && (
          <div ref={hubRegion} className={styles.hub} role="group" aria-label="Spiral identities"
            aria-describedby="hub-keyboard-help" tabIndex={0}
            onKeyDown={event => {
              if (event.target !== event.currentTarget && !projectedLinks.current.includes(event.target as HTMLAnchorElement)) return;
              const key = event.key;
              if (!['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
              event.preventDefault();
              const current = selected.current < 0 ? 0 : selected.current;
              const next = key === 'Home' ? 0 : key === 'End' ? worlds.length - 1 :
                current + (key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1);
              hubRegion.current?.focus({ preventScroll: true });
              selectStop(next);
            }}>
            <span id="hub-keyboard-help" className={styles.srOnly}>Use arrow keys to preview each world, Home and End for the first and last. Tab to its Enter link.</span>
            <div className={styles.hubTitle} data-hub-obstacle>
              <p className="eyebrow"><span lang="ja">内なる世界</span> / The inner world</p>
              <h2 className="display">Four worlds</h2>
            </div>
            {worlds.map((world, i) => (
              <Link key={world.slug} ref={element => { projectedLinks.current[i] = element; }}
                href={'/' + world.slug} prefetch={false}
                className={`${styles.marker} theme-${world.slug}`}
                data-hub-marker tabIndex={highlight !== null && highlight !== i ? -1 : 0}
                onPointerDown={event => {
                  event.currentTarget.dataset.hubPreviewOnly = String(event.pointerType === 'touch' && selected.current !== i);
                }}
                onPointerCancel={event => { delete event.currentTarget.dataset.hubPreviewOnly; }}
                onKeyDown={event => { delete event.currentTarget.dataset.hubPreviewOnly; }}
                onClick={event => {
                  if (event.currentTarget.dataset.hubPreviewOnly !== 'true') return;
                  delete event.currentTarget.dataset.hubPreviewOnly;
                  event.preventDefault();
                  selectStop(i);
                }}
                onPointerEnter={event => { if (event.pointerType === 'mouse') select(i); }}
                onFocus={() => select(i)}
                onBlur={event => {
                  if (!event.relatedTarget && event.currentTarget.dataset.projected !== 'true') {
                    hubRegion.current?.focus({ preventScroll: true });
                    return;
                  }
                  if (!event.relatedTarget?.closest('[data-role-preview]') && event.relatedTarget !== hubRegion.current) select(null);
                }}>
                <span>{world.name} <span aria-hidden="true">↗</span></span>
              </Link>
            ))}
            {role && highlight !== null && (
              <div data-role-preview className={`${styles.preview} theme-${role.slug}`}
                onPointerEnter={() => {
                  window.clearTimeout(hoverTimer.current); hoverTimer.current = undefined;
                }}
                onPointerLeave={event => { if (!event.currentTarget.contains(document.activeElement)) closePreviewSoon(); }}
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget) && !projectedLinks.current.includes(event.relatedTarget as HTMLAnchorElement)) select(null);
                }}>
                <span className="eyebrow"><span lang="ja">{role.japanese}</span> / {role.name}</span>
                <strong>{role.title}</strong>
                <p>{role.description}</p>
                <Link href={'/' + role.slug} prefetch={false}>Enter {role.name} <span aria-hidden="true">↗</span></Link>
              </div>
            )}
          </div>
        )}
        <div className={styles.bottom}>
          <div>
            {failure && <div className={styles.retry}>
              <p className={styles.notice} role="status">{failure}</p>
              <button type="button" onClick={retry}>Retry preview</button>
            </div>}
            {active && debug && <span className={styles.notice}>Local review · preview actors and brain</span>}
            {state === 'ready' && debug && <details className={styles.scrub} data-hub-obstacle>
              <summary>Chapters</summary>
              <div>
                {chapters.map((item, i) => (
                  <button type="button" key={item.name}
                    onClick={event => {
                      const details = event.currentTarget.closest('details')!;
                      details.open = false;
                      details.querySelector('summary')?.focus({ preventScroll: true });
                      scrubTo(i === 0 ? 0 : item.start + .001);
                    }}>{item.name}</button>
                ))}
                <button type="button" onClick={event => {
                  scrubTo(0);
                  event.currentTarget.closest('details')!.open = false;
                }}>Replay intro ↑</button>
              </div>
            </details>}
          </div>
          <Link href="/resume" data-hub-obstacle>Recruiter mode</Link>
        </div>
      </div>
    </section>
  );
}
