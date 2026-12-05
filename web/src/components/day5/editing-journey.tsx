'use client';

import { useEffect, useRef, useState, Fragment, type CSSProperties, type PointerEvent } from 'react';
import Image from 'next/image';
import { editorEdits, type EditComposition } from '@/content/editor-journey';
import { advanceJourney, beginGesture, boundedGesturePosition, characterProgress, clipProgress, gestureFraction, journeyIndex, journeyProgress, layerTransform, manualClip, mixHex, retargetGesture, rulerProgress, settlePosition, clamp01, INTENT_PX, SCROLL_IDLE, SETTLE_MS, type Direction, type JourneyMotion, type ScrollGesture } from './journey-motion';
import { EditViewer } from './editor-viewer';
import styles from './editing-journey.module.css';

const count = editorEdits.length;
const aliases = ['showreel', 'editing-timeline', 'selected-edits'];
const instant = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Preview({ edit, reduced }: { edit: EditComposition; reduced: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let live = true;
    const play = () => {
      if (document.hidden || reduced || instant()) { element.pause(); return; }
      void element.play().then(() => { if (live) setBlocked(false); }).catch(() => { if (live) setBlocked(true); });
    };
    play(); document.addEventListener('visibilitychange', play);
    return () => { live = false; element.pause(); document.removeEventListener('visibilitychange', play); };
  }, [reduced]);
  return <>{!failed && <video ref={video} muted loop playsInline preload="metadata" poster={edit.preview.poster} aria-label={`${edit.title} short preview`} onError={() => setFailed(true)}>
    {edit.preview.sources.map(source => <source key={source.src} {...source} onError={() => setBlocked(true)} />)}
  </video>}{(blocked || reduced) && !failed && <button className={styles.previewPlay} type="button" onClick={() => { void video.current?.play().then(() => setBlocked(false)).catch(() => setFailed(true)); }}>Play preview</button>}{failed && <span className={styles.previewStatus} role="status">Preview unavailable · poster shown</span>}</>;
}


function Timeline({ index, select, seek, progress }: { index: number; select: (index: number) => void; seek: (progress: number, final?: boolean) => void; progress: () => number }) {
  const body = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; offset: number } | null>(null);
  function cancel() {
    const drag = gesture.current;
    gesture.current = null;
    if (drag && body.current?.hasPointerCapture(drag.id)) body.current.releasePointerCapture(drag.id);
  }
  useEffect(() => {
    const track = body.current;
    const stop = () => {
      const drag = gesture.current;
      gesture.current = null;
      if (drag && track?.hasPointerCapture(drag.id)) track.releasePointerCapture(drag.id);
    };
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('popstate', stop);
    window.addEventListener('hashchange', stop);
    window.addEventListener('blur', stop);
    return () => { stop(); window.removeEventListener('wheel', stop); window.removeEventListener('popstate', stop); window.removeEventListener('hashchange', stop); window.removeEventListener('blur', stop); };
  }, []);
  function seekPointer(event: PointerEvent<HTMLDivElement>, final = false) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    seek(rulerProgress(event.clientX - drag.offset, bounds.left, bounds.width), final);
  }
  return <div className={styles.timeline} role="group" aria-label="Editing journey timeline">
    <div className={styles.timelineHeader}><span>SEQUENCE / PORTFOLIO</span><span>{String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span></div>
    <div className={styles.tracks} style={{ '--clips': count } as CSSProperties}>
      <div className={styles.trackLabels}><span>SCROLL</span><span>V2 · Photo</span><span>V1 · Video</span></div>
      <div ref={body} className={styles.trackBody} onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
        const target = event.target.closest('[data-editor-ruler], [data-editor-playhead]');
        const bounds = event.currentTarget.getBoundingClientRect();
        const ruler = event.currentTarget.querySelector('[data-editor-ruler]')?.getBoundingClientRect();
        // The top ruler is an absolute seek surface, even when touch hit
        // adjustment targets the nearby (focusable) playhead instead.
        const onRuler = Boolean(ruler && event.clientY >= ruler.top && event.clientY <= ruler.bottom &&
          event.clientX >= ruler.left && event.clientX <= ruler.right);
        if (!target && !onRuler) return;
        event.preventDefault();
        gesture.current = { id: event.pointerId, offset: !onRuler && target === head.current ? event.clientX - bounds.left - progress() * bounds.width : 0 };
        head.current?.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        seekPointer(event);
      }} onPointerMove={event => seekPointer(event)} onPointerUp={event => {
        if (gesture.current?.id !== event.pointerId) return;
        seekPointer(event, true); cancel();
      }} onPointerCancel={event => { if (gesture.current?.id === event.pointerId) { seek(progress(), true); cancel(); } }}
      onLostPointerCapture={event => { if (gesture.current?.id === event.pointerId) { gesture.current = null; seek(progress(), true); } }}>
        <div className={styles.ruler} data-editor-ruler aria-hidden="true">{editorEdits.map((edit, i) => <span key={edit.id}>{String(i + 1).padStart(2, '0')}</span>)}</div>
        {['Photo', 'Edit'].map((layer, row) => <div className={styles.track} key={layer} data-track={row === 0 ? 'V2' : 'V1'}>{editorEdits.map((edit, i) => <button key={edit.id} type="button" aria-label={`${layer} ${i + 1}: ${edit.title}`} aria-pressed={index === i} style={{ '--clip-color': edit.accent } as CSSProperties} onClick={() => select(i)}>{row === 0 ? 'P' : 'E'}{String(i + 1).padStart(2, '0')}</button>)}</div>)}
        <div ref={head} className={styles.playhead} data-editor-playhead role="slider" tabIndex={0} aria-label="Editing journey progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-orientation="horizontal" onKeyDown={event => {
          const steps: Record<string, number> = { ArrowLeft: -.01, ArrowDown: -.01, ArrowRight: .01, ArrowUp: .01, PageDown: -.1, PageUp: .1 };
          if (event.key !== 'Home' && event.key !== 'End' && !(event.key in steps)) return;
          event.preventDefault(); cancel();
          seek(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : clamp01(progress() + steps[event.key]), true);
        }} />
      </div>
    </div>
  </div>;
}

function Cutout({ edit, slot }: { edit: EditComposition; slot: number }) {
  // Original neutral silhouette, not a reconstruction of the owner.
  return edit.photograph ? <Image src={edit.photograph.src} alt={edit.photograph.alt} fill sizes="(max-width: 820px) 40vw, 35vw" style={{ objectPosition: edit.photograph.position || edit.photoPosition, transform: `scale(${edit.photograph.scale ?? 1})` }} /> :
    <div className={styles.cutout} role="img" aria-label={edit.photoAlt}>
      <svg viewBox="0 0 180 340" aria-hidden="true" className={styles.silhouette}>
        <ellipse cx="90" cy="330" rx="52" ry="5" fill="currentColor" opacity=".09" />
        <path d="M73 76 73 62Q57 47 60 30 64 10 88 9 114 8 119 33 122 49 107 64L107 77 131 87Q143 91 146 108L155 174 148 199 134 196 128 174 120 131 121 205 115 264 113 313 128 323 128 331 97 331 92 315 90 251 85 315 80 331 50 331 50 323 65 313 65 264 59 205 59 130 49 174 45 196 31 199 25 174 34 108Q37 91 49 87Z" fill="currentColor" opacity=".76" />
        <path d="M73 77Q90 88 107 77M60 205H120M90 251V218" stroke="currentColor" strokeWidth="1.3" fill="none" opacity=".35" />
      </svg>
      <span>PORTRAIT / {String(slot + 1).padStart(2, '0')} · Cutout pending</span>
    </div>;
}
function HeadingLetters({ text }: { text: string }) {
  let offset = 0;
  return <span aria-hidden="true">{text.split(' ').map((word, i) => <Fragment key={i}>{i > 0 && ' '}<span className={styles.word}>{Array.from(word).map((letter, j) => <span className={styles.letter} data-journey-letter key={j} data-letter-index={offset++}>{letter}</span>)}</span></Fragment>)}</span>;
}

// Only the selected composition owns the visual channels. Palette weights
// preserve the currently visible colour even when an entrance is interrupted.
function paint(frame: HTMLDivElement, sample: JourneyMotion, progress: number, direction: Direction, owner: string) {
  const { pose } = sample;
  const keys = [['left', 'left'], ['right', 'right'], ['left-ink', 'leftInk'], ['right-ink', 'rightInk'], ['accent', 'accent']] as const;
  for (const [css, key] of keys) {
    let color = editorEdits[0][key], sum = 0;
    sample.palette.forEach((weight, i) => { if (weight > 0) { color = mixHex(color, editorEdits[i][key], weight / (sum + weight)); sum += weight; } });
    frame.style.setProperty(`--${css}`, color);
  }
  frame.style.setProperty('--journey-progress', `${progress * 100}%`);
  frame.dataset.journeyProgress = progress.toFixed(5);
  frame.dataset.journeyDirection = String(direction);
  frame.dataset.journeyOwner = owner;
  frame.dataset.editIndex = String(pose.slot);
  frame.dataset.photoIndex = String(pose.photoSlot);
  frame.dataset.photoPhase = sample.photo.phase;
  frame.dataset.videoPhase = sample.video.phase;
  frame.dataset.editTarget = String(sample.target);
  frame.dataset.editSettled = String(pose.stable);
  frame.dataset.editPhase = sample.phase;
  frame.dataset.editTransition = String(sample.serial);
  frame.dataset.videoEntrance = sample.videoProgress.toFixed(4);
  frame.dataset.headingProgress = pose.headingProgress.toFixed(4);
  frame.dataset.titleProgress = pose.titleProgress.toFixed(4);
  frame.dataset.descriptionProgress = pose.descriptionProgress.toFixed(4);
  for (const node of frame.querySelectorAll<HTMLElement>('[data-journey-layer]')) {
    const kind = node.dataset.journeyLayer === 'photo' ? 'photo' : 'video';
    const active = Number(node.dataset.editSlot) === (kind === 'photo' ? pose.photoSlot : pose.slot);
    const opacity = kind === 'photo' ? pose.photoOpacity : pose.videoOpacity;
    node.style.opacity = active ? String(opacity) : '0';
    node.style.transform = active ? layerTransform(kind, pose) : 'none';
    node.setAttribute('aria-hidden', String(!active || opacity === 0));
  }
  for (const node of frame.querySelectorAll<HTMLElement>('[data-photo-heading]')) {
    const active = Number(node.dataset.photoHeading) === pose.photoSlot;
    node.style.opacity = active ? String(pose.headingOpacity) : '0';
    node.style.transform = active ? `translateX(${pose.headingX}px)` : 'none';
    node.setAttribute('aria-hidden', String(!active || pose.headingOpacity === 0 || pose.headingProgress === 0));
    if (active) {
      const letters = node.querySelectorAll<HTMLElement>('[data-journey-letter]');
      letters.forEach((letter, i) => {
        const p = characterProgress(pose.headingProgress, i, letters.length);
        letter.style.opacity = String(p);
        letter.style.transform = `translateX(${-.28 * (1 - p)}em)`;
      });
    }
  }
  for (const node of frame.querySelectorAll<HTMLElement>('[data-edit-metadata]')) {
    const active = Number(node.dataset.editMetadata) === pose.slot;
    node.style.opacity = active ? '1' : '0';
    node.setAttribute('aria-hidden', String(!active || pose.titleOpacity === 0));
    if (!active) continue;
    for (const title of node.querySelectorAll<HTMLElement>('[data-video-title]')) {
      title.style.opacity = String(pose.titleOpacity);
      title.style.transform = `translateY(${pose.titleY}px)`;
    }
    const description = node.querySelector<HTMLElement>('[data-video-description]');
    if (description) { description.style.opacity = String(pose.descriptionOpacity); description.style.transform = `translateY(${pose.descriptionY}px)`; }
  }
  const head = frame.querySelector('[data-editor-playhead]');
  head?.setAttribute('aria-valuenow', (progress * 100).toFixed(1));
  head?.setAttribute('aria-valuetext', `${Math.round(progress * 100)}%, ${editorEdits[sample.target].title}`);
  const open = frame.querySelector<HTMLElement>('[data-editor-open]');
  if (open) open.style.visibility = pose.stable ? 'visible' : 'hidden';
}

export function EditingJourney() {
  const region = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const motion = useRef<JourneyMotion | null>(null);
  const navigationProgress = useRef(0);
  const seekRef = useRef<(p: number, final?: boolean) => void>(() => {});
  const holdRef = useRef<() => void>(() => {});
  const viewerActive = useRef(false);
  const [status, setStatus] = useState({ index: 0, target: 0, ready: true, preview: true, visible: false, reduced: false });
  const previousStatus = useRef(status);
  const [viewer, setViewer] = useState<EditComposition | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { index, target, preview, visible, reduced } = status;
  const edit = editorEdits[index];

  useEffect(() => {
    const regionNode = region.current, stageNode = stage.current;
    if (!regionNode || !stageNode) return;
    const element: HTMLElement = regionNode, frame: HTMLDivElement = stageNode;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, target = 0, direction: Direction = 1;
    let gesture: ScrollGesture | null = null;
    let pending = 0, pendingAt = 0, reversal = 0, escape: Direction | null = null;
    let owner = 'history', restoreUntil = 0, anchorLanding = false;
    let manualGeometry: { start: number; travel: number } | null = null;
    let lastY = scrollY, lastTravel = 0, wasPinned = false, initialized = false;
    let lastPaintProgress = -1, lastPaintOwner = '';
    const geometry = () => {
      const rect = element.getBoundingClientRect(), bounds = frame.getBoundingClientRect();
      const travel = Math.max(1, rect.height - frame.offsetHeight);
      return { p: journeyProgress(rect.top, rect.height, frame.offsetHeight), travel,
        start: scrollY + rect.top, pinned: rect.top <= 1 && rect.bottom >= frame.offsetHeight - 1,
        visible: Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0) > bounds.height * .45 };
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(sample); };
    function cancelGesture() { gesture = null; pending = 0; reversal = 0; escape = null; }
    function write(progress: number) {
      const g = geometry(), p = clamp01(progress);
      navigationProgress.current = p;
      window.scrollTo({ top: g.start + p * g.travel, behavior: 'instant' });
      // The browser may round scroll coordinates to device pixels. Retain the
      // requested fractional position until a genuinely new scroll occurs.
      lastY = scrollY;
      if (owner === 'timeline') manualGeometry = { start: g.start, travel: g.travel };
    }
    function move(delta: number, desired: number, now: number, travel: number): boolean {
      if (Math.abs(delta) < .01) return Boolean(gesture);
      const dir: Direction = delta > 0 ? 1 : -1;
      if (escape === dir) return false;
      if (escape !== null) { escape = null; pending = 0; }
      if (!gesture) {
        if (target + dir < 0 || target + dir >= count) { escape = dir; owner = 'native'; return false; }
        pending = now - pendingAt < SCROLL_IDLE && Math.sign(pending) === dir ? pending + delta : delta;
        pendingAt = now;
        if (Math.abs(pending) < INTENT_PX) return true;
        gesture = beginGesture(target, navigationProgress.current, dir, count, now);
        if (!gesture) return false;
        // Preserve all intentional movement, not just the threshold-crossing event.
        desired = navigationProgress.current + pending / travel;
        pending = 0;
      } else {
        if (dir !== gesture.direction) {
          reversal += Math.abs(delta);
          if (reversal < INTENT_PX) { gesture.last = now; gesture.settle = undefined; return true; }
          gesture = retargetGesture(gesture, navigationProgress.current, dir, count, now);
          reversal = 0;
        } else { reversal = 0; gesture = retargetGesture(gesture, navigationProgress.current, dir, count, now); }
      }
      direction = gesture.direction; target = gesture.target; owner = 'native';
      write(boundedGesturePosition(gesture, desired));
      schedule(); return true;
    }
    function sample(now: number) {
      raf = 0;
      let g = geometry();
      const p = navigationProgress.current;
      if (!viewerActive.current && anchorLanding && now < restoreUntil) {
        // Legacy deep links explicitly open the first edit. Browser reload
        // restoration may run after hydration and try to restore an old clip.
        if (!g.pinned || g.p > .0001) { write(0); g = geometry(); }
        navigationProgress.current = 0; target = 0;
      } else if (anchorLanding) anchorLanding = false;
      if (!initialized) {
        initialized = true; navigationProgress.current = g.p; target = journeyIndex(g.p, count);
      } else if (!viewerActive.current) {
        if (owner === 'timeline' && manualGeometry &&
          (Math.abs(g.start - manualGeometry.start) > 1 || Math.abs(g.travel - manualGeometry.travel) > 1)) {
          // A layout change can move the stage offscreen before ResizeObserver
          // fires. Reproject the requested fraction, not an incidental offset.
          write(p); g = geometry();
        } else if (wasPinned && Math.abs(g.travel - lastTravel) > 1) {
          // Reproject a held manual fraction on resize; do not replay its edit.
          write(p); g = geometry();
        } else if (Math.abs(scrollY - lastY) > .1) {
          const delta = scrollY - lastY;
          if (owner === 'timeline' && g.pinned) {
            // Focus/scroll anchoring is not a new wheel, touch or key gesture.
            write(p);
          } else if (owner === 'timeline' || now < restoreUntil || !wasPinned) {
            // An external jump out of the stage must not trap the visitor.
            manualGeometry = null;
            cancelGesture(); owner = 'history'; navigationProgress.current = g.p; target = journeyIndex(g.p, count);
          } else {
            const consumed = move(delta, g.p, now, g.travel);
            if (!consumed) { navigationProgress.current = g.p; if (!g.pinned) cancelGesture(); }
            else if (!gesture || Math.abs(scrollY - lastY) > .1) write(navigationProgress.current);
          }
          g = geometry();
        }
        if (gesture && now - gesture.last >= SCROLL_IDLE) {
          if (!gesture.settle) gesture.settle = { from: navigationProgress.current, since: now };
          owner = 'settling';
          const elapsed = now - gesture.settle.since;
          write(media.matches ? gesture.goal : settlePosition(gesture.settle.from, gesture.goal, elapsed));
          if (media.matches || elapsed >= SETTLE_MS) { gesture = null; owner = 'native'; }
          g = geometry();
        }
      }
      lastY = scrollY; lastTravel = g.travel; wasPinned = g.pinned;
      const progress = navigationProgress.current, old = previousStatus.current, prior = motion.current;
      const fraction = gesture && target === gesture.target ? gestureFraction(gesture, progress) : null;
      const next = advanceJourney(prior, target, count, now, fraction, media.matches || !g.visible);
      motion.current = next;
      if (next !== prior || progress !== lastPaintProgress || owner !== lastPaintOwner) {
        paint(frame, next, progress, direction, owner); lastPaintProgress = progress; lastPaintOwner = owner;
      }
      const state = { index: next.pose.slot, target: next.target, ready: next.pose.stable,
        preview: next.video.phase !== 'exit' || next.pose.videoOpacity > .001, visible: g.visible, reduced: media.matches };
      if (old.index !== state.index || old.target !== state.target || old.ready !== state.ready || old.preview !== state.preview || old.visible !== state.visible || old.reduced !== state.reduced) {
        previousStatus.current = state; setStatus(state);
      }
      if (gesture || next.phase !== 'rest') schedule();
    }
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY) || viewerActive.current) return;
      const g = geometry();
      if (!g.pinned) return;
      restoreUntil = 0; anchorLanding = false; manualGeometry = null;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? frame.offsetHeight : 1);
      if (move(delta, navigationProgress.current + delta / g.travel, performance.now(), g.travel)) {
        event.preventDefault(); schedule();
      }
    }
    const nativeInput = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-editor-ruler],[data-editor-playhead],input,textarea,select,[contenteditable=true]')) return;
      restoreUntil = 0; anchorLanding = false; manualGeometry = null;
      if (owner === 'timeline') owner = 'native';
    };
    const scrollbarInput = (event: globalThis.PointerEvent) => {
      if (event.clientX >= document.documentElement.clientWidth && event.target === document.documentElement) nativeInput(event);
    };
    const pageKey = (event: KeyboardEvent) => {
      if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) nativeInput(event);
    };
    const restore = () => { cancelGesture(); owner = 'history'; anchorLanding = false; manualGeometry = null; restoreUntil = performance.now() + 850; schedule(); };
    const hash = () => {
      restore();
      const id = location.hash.slice(1);
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      anchorLanding = aliases.includes(id) || (!initialized && id === 'editing-journey' && navigation?.type === 'navigate');
      if (anchorLanding) { target = 0; write(0); }
    };
    const pageShown = () => { if (anchorLanding) { restoreUntil = performance.now() + 850; schedule(); } };
    seekRef.current = (p, final = false) => {
      const next = clamp01(p), old = navigationProgress.current;
      cancelGesture(); restoreUntil = 0; anchorLanding = false; owner = 'timeline'; initialized = true;
      if (next !== old) direction = next > old ? 1 : -1;
      target = manualClip(next, target, count, final); write(next); schedule();
    };
    holdRef.current = () => { cancelGesture(); restoreUntil = 0; anchorLanding = false; owner = 'timeline'; write(navigationProgress.current); schedule(); };
    const resize = new ResizeObserver(schedule); resize.observe(element); resize.observe(frame);
    element.addEventListener('wheel', wheel, { passive: false });
    element.addEventListener('touchstart', nativeInput, { passive: true });
    window.addEventListener('keydown', pageKey); window.addEventListener('pointerdown', scrollbarInput); window.addEventListener('pageshow', pageShown); window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', hash); window.addEventListener('popstate', restore); window.addEventListener('portfolio:chapter', restore);
    media.addEventListener('change', schedule); hash();
    return () => { cancelAnimationFrame(raf); cancelGesture(); resize.disconnect(); seekRef.current = () => {}; holdRef.current = () => {};
      element.removeEventListener('wheel', wheel); element.removeEventListener('touchstart', nativeInput); window.removeEventListener('keydown', pageKey); window.removeEventListener('pointerdown', scrollbarInput); window.removeEventListener('pageshow', pageShown);
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); window.removeEventListener('hashchange', hash);
      window.removeEventListener('popstate', restore); window.removeEventListener('portfolio:chapter', restore); media.removeEventListener('change', schedule); };
  }, []);

  function seek(p: number, final = false) { seekRef.current(p, final); }
  const palette = { '--left': editorEdits[0].left, '--right': editorEdits[0].right, '--left-ink': editorEdits[0].leftInk, '--right-ink': editorEdits[0].rightInk, '--accent': editorEdits[0].accent } as CSSProperties;
  return <section id="editing-journey" ref={region} className={styles.journey} aria-labelledby="journey-title" style={{ '--edits': count } as CSSProperties}>
    {aliases.map(id => <span key={id} id={id} className={styles.alias} aria-hidden="true" />)}
    <div ref={stage} className={styles.stage} style={palette} data-nav-tone="light" data-edit-index="0" data-edit-settled="true" data-journey-progress="0.00000">
      <div className={styles.left}>
        <div className={styles.leftHead}><p className="eyebrow" id="journey-title">THE EDITING JOURNEY</p><div className={styles.headingStack}>{editorEdits.map((item, i) => <h2 key={item.id} data-photo-heading={i} aria-hidden={i !== 0} aria-label={item.photoHeading}><HeadingLetters text={item.photoHeading} /></h2>)}</div></div>
        <div className={styles.photoRegion}>{editorEdits.map((item, i) => <div key={item.id} className={styles.photoLayer} data-journey-layer="photo" data-edit-slot={i} aria-hidden={i !== 0}><Cutout edit={item} slot={i} /></div>)}</div>
      </div>
      <div className={styles.right}>
        <div className={styles.rightHead}><span>映像 / MOTION WORK</span><span>PORTFOLIO SEQUENCE</span></div>
        <div className={styles.videoRegion}>{editorEdits.map((item, i) => <div key={item.id} data-journey-layer="video" data-edit-slot={i} className={styles.videoLayer} aria-hidden={i !== 0}>
          <div className={styles.film} style={{ aspectRatio: item.aspectRatio, backgroundImage: `url("${item.preview.poster}")` }}>
            {i === index && preview && visible && !viewer && <Preview key={item.id} edit={item} reduced={reduced} />}
            {item.placeholder && <span className={styles.demoLabel}>Original demo · footage pending</span>}
          </div>
        </div>)}<button ref={trigger} data-editor-open className={styles.openFilm} type="button" aria-label={`Open full video: ${edit.title}`} onClick={() => { if (!motion.current?.pose.stable) return; viewerActive.current = true; holdRef.current(); setViewer(editorEdits[motion.current.pose.slot]); }}><span className={styles.openFilmLabel}>▶ &nbsp; View full edit</span></button></div>
        <div className={styles.metadata}>{editorEdits.map((item, i) => <div key={item.id} className={styles.metadataLayer} data-edit-metadata={i} aria-hidden={i !== 0}><p data-video-title className="eyebrow">EDIT {String(i + 1).padStart(2, '0')} / {item.placeholder ? 'PROVISIONAL' : 'APPROVED'}</p><h3 data-video-title>{item.title}</h3><p data-video-description>{item.description}</p></div>)}</div>
        <Timeline index={target} select={slot => seek(clipProgress(slot, count), true)} seek={seek} progress={() => navigationProgress.current} />
      </div>
    </div>
    {viewer && <EditViewer edit={viewer} onClose={() => { setViewer(null); requestAnimationFrame(() => { viewerActive.current = false; holdRef.current(); trigger.current?.focus({ preventScroll: true }); }); }} />}
  </section>;
}
