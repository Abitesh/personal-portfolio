'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import { profile, worlds } from '@/content/portfolio';
import { chapters, hubOrbitStart, hubStart, mindFrame, portrait, spiral, unit } from './cinematic';
import { markWorldArrival, readEntry, readSessionEntry, recordHubEntry, type HubEntry } from './hub-navigation';
import styles from './opening.module.css';

const CinematicCanvas = dynamic(() => import('./cinematic-canvas'), { ssr: false });
const reviewEnabled = process.env.NEXT_PUBLIC_DAY3_REVIEW === '1';
type PreviewState = 'idle' | 'loading' | 'ready' | 'fallback';

export function OpeningExperience() {
  const router = useRouter();
  const section = useRef<HTMLElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const progress = useRef(0);
  const selected = useRef(-1);
  const projectedLinks = useRef<(HTMLAnchorElement | null)[]>([]);
  const transition = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const navigating = useRef(false);
  const restore = useRef<HubEntry | null>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const stopButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const restoreFocus = useRef<number | null>(null);
  const [state, setState] = useState<PreviewState>('idle');
  const [failure, setFailure] = useState('');
  const [chapter, setChapter] = useState(0);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [entering, setEntering] = useState<number | null>(null);
  const active = state === 'loading' || state === 'ready';
  const [debug, setDebug] = useState(false);
  const retry = () => { setFailure(''); setState('loading'); };
  const onReady = useCallback(() => setState('ready'), []);
  const onFailure = useCallback((message: string) => {
    setFailure(message);
    setState('fallback');
  }, []);

  useEffect(() => {
    if (!reviewEnabled || window.location.hostname !== '127.0.0.1') return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function configure() {
      setDebug(new URLSearchParams(location.search).get('day3debug') === '1');
      setState(preference.matches ? 'fallback' : 'loading');
      setFailure('');
    }
    try {
      if (window.location.hash === '#spiral') {
        restore.current = readSessionEntry();
      } else if (!window.location.hash) {
        restore.current = readEntry(history.state?.day3Hub);
      }
    } catch { restore.current = null; }
    configure();
    preference.addEventListener('change', configure);
    return () => preference.removeEventListener('change', configure);
  }, []);

  const scrubTo = useCallback((value: number) => {
    if (!trigger.current) return;
    const { start, end } = trigger.current;
    progress.current = unit(value);
    window.scrollTo({ top: start + (end - start) * unit(value), behavior: 'instant' });
    ScrollTrigger.update();
  }, []);

  useEffect(() => {
    if (!active || !section.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const update = ({ progress: value }: ScrollTrigger) => {
      progress.current = value;
      section.current?.style.setProperty('--portrait-ink', String(mindFrame(value).title));
      const index = chapters.findLastIndex(item => value + .00025 >= item.start);
      setChapter(Math.max(0, index));
      if (value < hubStart) { setHighlight(null); selected.current = -1; }
    };
    const instance = ScrollTrigger.create({
      trigger: section.current,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: update,
      onRefresh: update,
    });
    trigger.current = instance;
    return () => { instance.kill(); trigger.current = null; };
  }, [active]);

  useEffect(() => {
    if (!active && window.location.hash === '#spiral') {
      document.getElementById('worlds')?.scrollIntoView();
    }
    if (state !== 'ready') return;
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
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
  }, [active, scrubTo, state]);

  useEffect(() => {
    function resume() {
      animation.current?.cancel();
      animation.current = null;
      navigating.current = false;
      setEntering(null);
    }
    function cancel(event: KeyboardEvent) {
      if (event.key === 'Escape' && navigating.current && animation.current?.playState === 'running') resume();
    }
    window.addEventListener('pageshow', resume);
    window.addEventListener('popstate', resume);
    window.addEventListener('keydown', cancel);
    return () => {
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('popstate', resume);
      window.removeEventListener('keydown', cancel);
      animation.current?.cancel();
      window.clearTimeout(hoverTimer.current);
    };
  }, []);

  function select(index: number | null) {
    window.clearTimeout(hoverTimer.current);
    selected.current = index ?? -1;
    setHighlight(index);
  }

  function closePreviewSoon() {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => select(null), 320);
  }

  function enter(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (navigating.current) return;
    navigating.current = true;
    const world = worlds[index];
    const entry: HubEntry = { progress: Math.max(hubStart, progress.current), role: world.slug };
    recordHubEntry(entry);
    select(index);
    const bounds = event.currentTarget.getBoundingClientRect();
    setEntering(index);

    const panel = transition.current;
    const move = () => {
      markWorldArrival(world.slug);
      router.push('/' + world.slug, { scroll: true });
    };
    if (!panel || !panel.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      move();
      return;
    }
    const x = bounds.x, y = bounds.y, w = bounds.width, h = bounds.height;
    panel.dataset.world = world.slug;
    const expansion = panel.animate([
      { clipPath: `polygon(${x - 10}px ${y + 5}px, ${x + w + 15}px ${y - 11}px, ${x + w + 5}px ${y + h + 10}px, ${x - 15}px ${y + h}px)`, opacity: 1 },
      { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', opacity: 1 },
    ], { duration: 660, easing: 'cubic-bezier(.65,.04,.20,1)', fill: 'forwards' });
    animation.current = expansion;
    void expansion.finished.then(() => {
      if (animation.current === expansion) move();
    }, () => {});
  }

  const phase = chapters[chapter];
  const hub = state === 'ready' && phase.start >= hubStart;
  useEffect(() => {
    if (!hub || restoreFocus.current === null) return;
    const index = restoreFocus.current;
    restoreFocus.current = null;
    stopButtons.current[index]?.focus({ preventScroll: true });
  }, [hub]);
  const portraitVisible = !active || (state === 'ready' && phase.start >= portrait && phase.start < .73);
  const role = highlight === null ? null : worlds[highlight];
  return (
    <section ref={section} className={`${styles.opening} ${active ? styles.enhanced : ''}`}
      aria-label="Opening cinematic" data-cinematic-state={state} data-cinematic-chapter={phase.name}>
      <div className={styles.stage}>
        {active && <CinematicCanvas progress={progress} selected={selected} links={projectedLinks}
          onReady={onReady} onFailure={onFailure} />}
        <div className={styles.hud}>
          <span><span lang="ja">序章</span> / {active ? phase.name : 'Introduction'}</span>
          <a href="#worlds">Skip intro <span aria-hidden="true">↓</span></a>
        </div>
        {state === 'loading' && <p role="status" className={styles.loading}>Loading the private city preview…</p>}
        {portraitVisible ? (
          <div className={styles.caption}>
            <p className="eyebrow">{active ? 'Sakura-dori / Yokohama' : 'One mind. Four worlds.'}</p>
            <h1 className="display">ABITESH</h1>
            <p className="editorial">{profile.title}</p>
            <p className={styles.bio}><strong>{profile.name}</strong> · B.Tech Computer Science and Engineering at NIT Rourkela · Class of 2028</p>
            {!active && <a className="button" href="#worlds">Explore worlds ↗</a>}
          </div>
        ) : <h1 className={styles.srOnly}>{profile.displayName} — {profile.title}</h1>}
        {hub && (
          <div className={styles.hub} aria-label="Spiral identities">
            <div className={styles.hubTitle}>
              <p className="eyebrow"><span lang="ja">内なる世界</span> / The inner world</p>
              <h2 className="display">Four worlds</h2>
            </div>
            {worlds.map((world, i) => (
              <Link key={world.slug} ref={element => { projectedLinks.current[i] = element; }}
                href={'/' + world.slug} prefetch={false}
                className={`${styles.marker} theme-${world.slug}`}
                onPointerEnter={event => { if (event.pointerType === 'mouse') select(i); }}
                onPointerLeave={event => { if (event.currentTarget !== document.activeElement) closePreviewSoon(); }}
                onFocus={() => select(i)}
                onBlur={event => { if (!event.relatedTarget?.closest('[data-role-preview]')) select(null); }}
                onClick={event => enter(event, i)}>
                <span>{world.name} <span aria-hidden="true">↗</span></span>
              </Link>
            ))}
            {role && highlight !== null && (
              <div data-role-preview className={`${styles.preview} theme-${role.slug}`}
                onPointerEnter={() => window.clearTimeout(hoverTimer.current)}
                onPointerLeave={event => { if (!event.currentTarget.contains(document.activeElement)) closePreviewSoon(); }}
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget) && !projectedLinks.current.includes(event.relatedTarget as HTMLAnchorElement)) select(null);
                }}>
                <span className="eyebrow"><span lang="ja">{role.japanese}</span> / {role.name}</span>
                <strong>{role.title}</strong>
                <p>{role.description}</p>
                <Link href={'/' + role.slug} prefetch={false} onClick={event => enter(event, highlight)}>Enter {role.name} <span aria-hidden="true">↗</span></Link>
              </div>
            )}
            <div className={styles.levels} aria-label="Spiral stops">
              {worlds.map((world, i) => (
                <button type="button" key={world.slug} ref={element => { stopButtons.current[i] = element; }}
                  onClick={() => {
                  const t = (spiral.roles[i] - spiral.roles[0]) / (spiral.roles[3] - spiral.roles[0]);
                  scrubTo(hubOrbitStart + (1 - hubOrbitStart) * t);
                  select(i);
                }}>{world.name}</button>
              ))}
            </div>
          </div>
        )}
        <div className={styles.bottom}>
          <div>
            {failure && <div className={styles.retry}>
              <p className={styles.notice} role="status">{failure}</p>
              <button type="button" onClick={retry}>Retry preview</button>
            </div>}
            {active && debug && <span className={styles.notice}>Local review · preview actors and brain</span>}
            {state === 'ready' && <details className={styles.scrub}>
              <summary>Chapters</summary>
              <div>
                {chapters.map((item, i) => (
                  <button type="button" key={item.name}
                    onClick={event => {
                      scrubTo(i === 0 ? 0 : item.start + .001);
                      event.currentTarget.closest('details')!.open = false;
                      event.currentTarget.closest('details')!.querySelector('summary')?.focus({ preventScroll: true });
                    }}>{item.name}</button>
                ))}
                <button type="button" onClick={event => {
                  scrubTo(0);
                  event.currentTarget.closest('details')!.open = false;
                }}>Replay intro ↑</button>
              </div>
            </details>}
          </div>
          <Link href="/resume">Recruiter mode <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <div ref={transition} className={styles.transition} data-active={entering !== null} aria-hidden="true">
        {entering !== null && <span>{worlds[entering].name}</span>}
      </div>
    </section>
  );
}
