'use client';

import { useEffect, useRef, useState, Fragment, type CSSProperties, type PointerEvent } from 'react';
import Image from 'next/image';
import { editorEdits, type EditComposition } from '@/content/editor-journey';
import { advanceJourney, characterProgress, clipProgress, journeyIndex, journeyProgress, layerTransform, manualClip, mixHex, rulerProgress, settlePosition, clamp01, wheelIntent, nextDestination, entranceJourney, departJourney, resumeJourney, INTENT_PX, SCROLL_IDLE, SETTLE_MS, MAX_DRIVE_MS, EXIT_MS, type Direction, type JourneyMotion, type WheelBurst } from './journey-motion';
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
    const cover = regionNode?.closest<HTMLElement>('[data-editor-cover]');
    const studio = cover?.querySelector<HTMLElement>('#motion-studio');
    const workflow = document.getElementById('editing-process');
    if (!regionNode || !stageNode || !cover || !studio || !workflow) return;
    const element = regionNode, frame = stageNode, wrapper = cover, workflowNode = workflow, studioNode = studio;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    type Travel = { from: number; goal: number; desired: number; began: number; last: number; settle?: { from: number; since: number }; direction: Direction; panel: boolean };
    let raf = 0, target = 0, destination = -1, direction: Direction = 1;
    let burst: WheelBurst | null = null, travel: Travel | null = null;
    let departure: { from: JourneyMotion; since: number } | null = null;
    let owner = 'history', initialized = false, panelArrived = false, chromeSince = 0;
    let manualGeometry: { start: number; travel: number } | null = null;
    let lastY = scrollY, lastTravel = 0, lastStart = 0, wasPinned = false;
    let lastPaintProgress = -1, lastPaintOwner = '', lastPanel = '';
    let entryUntil = 0, historyPending = false;
    // Legacy fragments are explicit chapter destinations, not saved fractional
    // playhead positions. Keep their history entries in manual restoration mode
    // even after a timeline seek; a reload must start at Edit 01.
    let restorationBeforeLegacy: ScrollRestoration | null = null;
    const syncLegacyRestoration = () => {
      if (aliases.includes(location.hash.slice(1))) {
        if (restorationBeforeLegacy === null) {
          const saved = history.state?.portfolioEditorLegacyRestoration;
          restorationBeforeLegacy = saved === 'auto' || saved === 'manual' ? saved : history.scrollRestoration;
          // Merge with Next's existing history metadata; never replace its state.
          history.replaceState({ ...history.state, portfolioEditorLegacyRestoration: restorationBeforeLegacy }, '');
        }
        history.scrollRestoration = 'manual';
      } else if (restorationBeforeLegacy !== null) {
        history.scrollRestoration = restorationBeforeLegacy;
        restorationBeforeLegacy = null;
      }
    };
    const studioWasInert = studioNode.inert;
    let touch: { x: number; y: number; delta: number; accepted: boolean; controlled: boolean } | null = null;
    const geometry = () => {
      const rect = element.getBoundingClientRect(), bounds = frame.getBoundingClientRect();
      const length = Math.max(1, rect.height - frame.offsetHeight), start = scrollY + rect.top;
      const studioStart = scrollY + wrapper.getBoundingClientRect().top;
      return { p: journeyProgress(rect.top, rect.height, frame.offsetHeight), travel: length, start, studioStart,
        entryStart: Math.max(studioStart, start - frame.offsetHeight), workflow: scrollY + workflowNode.getBoundingClientRect().top,
        // Mobile device-pixel rounding can leave the measured anchor a fraction
        // of a CSS pixel from zero even after an exact scrollTo.
        pinned: rect.top <= 2 && rect.bottom >= frame.offsetHeight - 2,
        visible: Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0) > bounds.height * .45,
        panel: clamp01(1 - rect.top / Math.max(1, frame.offsetHeight)) };
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(sample); };
    function cancelInput() { travel = null; burst = null; departure = null; touch = null; }
    function writeY(y: number) {
      window.scrollTo({ top: y, behavior: 'instant' });
      lastY = scrollY;
      navigationProgress.current = geometry().p;
    }
    function write(progress: number) {
      const g = geometry(), p = clamp01(progress);
      writeY(g.start + p * g.travel);
      // Preserve the requested fraction rather than the rounded device pixel.
      navigationProgress.current = p;
      if (owner === 'timeline') manualGeometry = { start: g.start, travel: g.travel };
    }
    function resetPanel() {
      panelArrived = false; departure = null; motion.current = null; chromeSince = 0;
      target = 0;
    }
    function adopt(g = geometry()) {
      navigationProgress.current = g.p;
      destination = scrollY < g.start - 1 ? -1 : scrollY >= g.workflow - 1 ? count : journeyIndex(g.p, count);
      target = destination < 0 ? 0 : Math.min(count - 1, destination);
      if (destination < 0 || destination === count) resetPanel();
      else if (!panelArrived && g.pinned) { panelArrived = true; chromeSince = performance.now(); motion.current = entranceJourney(motion.current, target, count, chromeSince, media.matches); }
    }
    function canControl(delta: number, g = geometry()) {
      if (viewerActive.current || !delta) return false;
      if (travel) return true;
      if (scrollY >= g.workflow - 1 || scrollY < g.studioStart - 1) return false;
      if (scrollY < g.entryStart - 1 && scrollY + delta < g.entryStart) return false;
      // Native scrolling through tall Studio content and outside the exhibition.
      if (destination < 0 && scrollY <= g.studioStart + 1 && delta < 0) return false;
      return true;
    }
    function accept(dir: Direction, delta: number, now: number) {
      const g = geometry();
      entryUntil = 0; manualGeometry = null; direction = dir;
      // A fresh gesture retargets from the requested edit, not the unfinished
      // photograph/video. An entry cannot skip Edit 01 before the panel arrives.
      const priorDestination = destination;
      const next = nextDestination(destination, dir, count, panelArrived);
      destination = next; owner = 'native';
      if (next >= 0 && next < count) target = next;
      if (next === -1 && panelArrived && motion.current) departure = { from: motion.current, since: now };
      else if (departure) {
        if (motion.current && panelArrived) motion.current = resumeJourney(motion.current, target, count, now);
        departure = null;
      }
      const goal = next < 0 ? g.studioStart : next === count ? g.workflow :
        next === 0 && (priorDestination < 0 || !panelArrived) ? g.start : g.start + clipProgress(next, count) * g.travel;
      travel = { from: scrollY, goal, desired: scrollY, began: now, last: now, direction: dir, panel: next === -1 || !panelArrived };
      drive(delta, now);
    }
    function drive(delta: number, now: number) {
      const active = travel;
      if (!active || active.settle) return;
      active.last = now;
      const low = Math.min(active.from, active.goal), high = Math.max(active.from, active.goal);
      // The scroll displacement is bounded by the selected destination. Keep
      // a reverse panel stationary until the outgoing media has disappeared.
      active.desired = Math.max(low, Math.min(high, active.desired + delta));
      if (!departure) writeY(active.desired);
      schedule();
    }
    function sample(now: number) {
      raf = 0;
      wrapper.style.setProperty('--editor-studio-height', `${studioNode.offsetHeight}px`);
      let g = geometry();
      if (!initialized) { initialized = true; adopt(g); historyPending = false; }
      const guardingEntry = !viewerActive.current && entryUntil > now;
      if (guardingEntry) {
        // Both canonical and legacy chapter entry own the initial anchor while
        // hydration, mobile viewport sizing and native hash restoration settle.
        // Do not let an incidental scroll adopt Studio or another clip.
        if (Number.isFinite(entryUntil) && lastTravel > 0 && (Math.abs(g.start - lastStart) > 1 || Math.abs(g.travel - lastTravel) > 1)) entryUntil = now + 850;
        if (Math.abs(scrollY - g.start) > .5) { write(0); g = geometry(); }
        destination = 0; target = 0; navigationProgress.current = 0;
      }
      const p = navigationProgress.current;
      if (!viewerActive.current && !guardingEntry) {
        const changedGeometry = Math.abs(g.start - lastStart) > 1 || Math.abs(g.travel - lastTravel) > 1;
        if (owner === 'timeline' && manualGeometry &&
          (Math.abs(g.start - manualGeometry.start) > 1 || Math.abs(g.travel - manualGeometry.travel) > 1)) {
          write(p); g = geometry();
        } else if (travel && changedGeometry && lastTravel > 0) {
          // Resize invalidates pixel endpoints. Retain the logical request.
          travel.goal = destination < 0 ? g.studioStart : destination === count ? g.workflow :
            destination === 0 && !panelArrived ? g.start : g.start + clipProgress(destination, count) * g.travel;
          travel.from = scrollY; travel.desired = scrollY; travel.settle = { from: scrollY, since: now };
        } else if (!travel && wasPinned && changedGeometry && owner !== 'history' && destination >= 0 && destination < count) {
          write(p); g = geometry();
        } else if (Math.abs(scrollY - lastY) > .1) {
          // Scroll observation is not an input gesture. It can adopt history,
          // native/scrollbar movement, or protect a held manual fraction, but
          // never starts a new destination or restarts a settle clock.
          if (travel) {
            if (scrollY < g.studioStart - 2 || scrollY > g.workflow + 2) { cancelInput(); owner = 'history'; adopt(g); }
          } else if (owner === 'timeline' && g.pinned) { write(p); g = geometry(); }
          else { manualGeometry = null; owner = 'history'; adopt(g); }
        }
        if (departure) {
          const exit = departJourney(departure.from, departure.since, now, media.matches);
          motion.current = exit.motion;
          if (exit.done) {
            resetPanel();
            if (travel) {
              // If input is still active, the blank panel can follow it. Otherwise
              // the stored return destination resolves without another gesture.
              travel.from = scrollY; travel.desired = scrollY; travel.began = now;
            }
          }
        }
        if (travel && !departure) {
          const active = travel;
          // Momentum cannot postpone settling. A still-active, non-decaying
          // covering gesture may keep driving the panel directly; once it
          // decays or goes idle, settle to the accepted destination.
          const driveExpired = now - active.began >= MAX_DRIVE_MS && (!active.panel || Boolean(burst?.decaying));
          if (media.matches || now - active.last >= SCROLL_IDLE || driveExpired || Math.abs(active.goal - scrollY) < 1) {
            active.settle ??= { from: scrollY, since: now };
          }
          if (active.settle) {
            owner = 'settling';
            const elapsed = now - active.settle.since;
            writeY(media.matches ? active.goal : settlePosition(active.settle.from, active.goal, elapsed));
            if (media.matches || elapsed >= SETTLE_MS || Math.abs(active.goal - scrollY) < .5) {
              writeY(active.goal); travel = null; owner = 'native';
            }
          }
          g = geometry();
        }
      }
      if (!departure && !panelArrived && g.pinned && destination >= 0 && destination < count) {
        panelArrived = true; chromeSince = now;
        motion.current = entranceJourney(motion.current, target, count, now, media.matches);
      }
      if (!travel && !departure && scrollY < g.start - 1 && panelArrived) resetPanel();
      lastY = scrollY; lastTravel = g.travel; lastStart = g.start; wasPinned = g.pinned;
      const progress = navigationProgress.current, old = previousStatus.current, prior = motion.current;
      const fraction = travel && destination >= 0 && destination < count && panelArrived &&
        Math.abs(travel.goal - travel.from) > 1 ? clamp01((scrollY - travel.from) / (travel.goal - travel.from)) : null;
      const outside = scrollY >= g.workflow - 1;
      const next = departure && motion.current ? motion.current : panelArrived ?
        advanceJourney(prior, target, count, now, fraction, media.matches || outside) :
        advanceJourney(null, 0, count, now, null, true);
      if (panelArrived || departure) motion.current = next;
      const panel = departure ? 'departing' : !panelArrived ? (g.panel > 0 && g.panel < 1 ? 'covering' : 'waiting') : next.pose.stable ? 'established' : 'arriving';
      // Keep the covered Studio out of the keyboard/accessibility order.
      const covered = scrollY >= g.start - 1;
      if (studioNode.inert !== covered) studioNode.inert = covered;
      frame.dataset.panelState = panel;
      frame.dataset.panelProgress = g.panel.toFixed(5);
      frame.dataset.navigationTarget = String(destination);
      const chrome = departure ? clamp01(1 - (now - departure.since) / EXIT_MS) : panelArrived ? (media.matches ? 1 : clamp01((now - chromeSince) / 480)) : 0;
      frame.style.setProperty('--journey-chrome', String(chrome));
      if (departure || next !== prior || progress !== lastPaintProgress || owner !== lastPaintOwner || panel !== lastPanel) {
        paint(frame, next, progress, direction, owner);
        if (!panelArrived || departure) frame.dataset.editSettled = 'false';
        lastPaintProgress = progress; lastPaintOwner = owner; lastPanel = panel;
      }
      // Keep the departing preview alive, but never mount media on a blank panel.
      const state = { index: next.pose.slot, target: next.target, ready: panelArrived && !departure && next.pose.stable,
        preview: (panelArrived || Boolean(departure)) && next.pose.videoOpacity > .001,
        visible: g.visible && !outside && (panelArrived || Boolean(departure)), reduced: media.matches };
      if (old.index !== state.index || old.target !== state.target || old.ready !== state.ready || old.preview !== state.preview || old.visible !== state.visible || old.reduced !== state.reduced) {
        previousStatus.current = state; setStatus(state);
      }
      if (travel || departure || (Number.isFinite(entryUntil) && entryUntil > now && !g.pinned) || (panelArrived && !outside && (next.phase !== 'rest' || chrome < 1))) schedule();
    }
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY) || viewerActive.current) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? frame.offsetHeight : 1);
      if (delta) entryUntil = 0;
      if (!canControl(delta)) return;
      const now = performance.now();
      const result = wheelIntent(burst, delta, event.timeStamp); burst = result.burst;
      event.preventDefault();
      if (result.accepted) accept(burst.direction, burst.direction * burst.total, now);
      else if (result.continuation) drive(delta, now);
      schedule();
    }
    const excluded = (event: Event) => event.target instanceof Element && Boolean(event.target.closest('[data-editor-ruler],[data-editor-playhead],input,textarea,select,[contenteditable=true],dialog'));
    const touchStart = (event: TouchEvent) => {
      if (excluded(event) || event.touches.length !== 1 || viewerActive.current) return;
      const point = event.touches[0]; touch = { x: point.clientX, y: point.clientY, delta: 0, accepted: false, controlled: false };
      entryUntil = 0;
    };
    const touchMove = (event: TouchEvent) => {
      if (!touch || event.touches.length !== 1 || viewerActive.current) return;
      const point = event.touches[0], delta = touch.y - point.clientY;
      if (!touch.controlled && Math.abs(point.clientX - touch.x) > Math.abs(delta) + 8) { touch = null; return; }
      touch.y = point.clientY;
      if (!touch.controlled && !canControl(delta)) return;
      if (!event.cancelable) return;
      event.preventDefault(); touch.controlled = true; touch.delta += delta;
      const now = performance.now();
      if (!touch.accepted && Math.abs(touch.delta) >= INTENT_PX) {
        touch.accepted = true; burst = null; accept(touch.delta > 0 ? 1 : -1, touch.delta, now);
      } else if (touch.accepted && travel && Math.sign(delta) === travel.direction) drive(delta, now);
      else if (touch.accepted && travel && Math.abs(delta) >= INTENT_PX) accept(delta > 0 ? 1 : -1, delta, now);
    };
    const touchEnd = () => { if (touch?.controlled && travel) travel.last = performance.now() - SCROLL_IDLE; touch = null; schedule(); };
    const pageKey = (event: KeyboardEvent) => {
      // Tab and assistive keyboard navigation must also release legacy arrival ownership.
      if (event.isTrusted) entryUntil = 0;
      if (event.defaultPrevented || excluded(event) || viewerActive.current || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'Home' || event.key === 'End') { cancelInput(); entryUntil = 0; manualGeometry = null; owner = 'history'; schedule(); return; }
      const step = event.key === 'ArrowDown' ? 60 : event.key === 'ArrowUp' ? -60 : event.key === 'PageDown' ? frame.offsetHeight : event.key === 'PageUp' ? -frame.offsetHeight : event.key === ' ' && !(event.target instanceof Element && event.target.closest('button,a')) ? (event.shiftKey ? -1 : 1) * frame.offsetHeight : 0;
      if (step) entryUntil = 0;
      if (!step || !canControl(step)) return;
      event.preventDefault(); if (event.repeat) return;
      burst = null; accept(step > 0 ? 1 : -1, step, performance.now()); schedule();
    };
    const scrollbarInput = (event: globalThis.PointerEvent) => {
      // Any real pointer interaction releases the short arrival guard.
      if (event.isTrusted) entryUntil = 0;
      if (event.clientX >= document.documentElement.clientWidth && event.target === document.documentElement) {
        cancelInput(); manualGeometry = null; owner = 'history'; schedule();
      }
    };
    function directChapter(id: string) {
      syncLegacyRestoration();
      cancelInput(); manualGeometry = null; entryUntil = 0; initialized = true; owner = 'chapter';
      resetPanel();
      const g = geometry();
      if (id === 'motion-studio') { destination = -1; studioNode.inert = false; writeY(g.studioStart); }
      else if (id === 'editing-journey' || aliases.includes(id)) {
        destination = 0; target = 0; write(0);
        // A legacy URL is an explicit request for the opening edit, including
        // on reload. Browser history restoration may arrive after load or a
        // timer deadline. Keep anchor ownership until actual user input, a
        // timeline seek, or a chapter/history change; no input is locked.
        entryUntil = aliases.includes(id) ? Number.POSITIVE_INFINITY : performance.now() + 850;
      } else if (id === 'editing-process') { destination = count; writeY(g.workflow); }
      else { owner = 'history'; adopt(g); }
      schedule();
    }
    const restore = () => {
      const id = location.hash.slice(1);
      syncLegacyRestoration();
      if (aliases.includes(id)) {
        // A reload or traversal can emit popstate before native scroll
        // restoration. Never discard an explicit legacy entry in that path.
        historyPending = false;
        if (entryUntil !== Number.POSITIVE_INFINITY) directChapter(id);
        else schedule();
        return;
      }
      cancelInput(); entryUntil = 0; manualGeometry = null; owner = 'history';
      historyPending = true; initialized = false; schedule();
    };
    const hash = () => {
      const id = location.hash.slice(1);
      syncLegacyRestoration();
      if (aliases.includes(id)) {
        historyPending = false;
        if (entryUntil !== Number.POSITIVE_INFINITY) directChapter(id);
        else schedule();
        return;
      }
      if (historyPending) { historyPending = false; schedule(); return; }
      directChapter(id);
    };
    const chapter = (event: Event) => { historyPending = false; directChapter(String((event as CustomEvent<string>).detail)); };
    const pageShown = () => {
      syncLegacyRestoration();
      if (entryUntil && Number.isFinite(entryUntil)) entryUntil = performance.now() + 850;
      schedule();
    };
    seekRef.current = (p, final = false) => {
      const next = clamp01(p), old = navigationProgress.current;
      cancelInput(); entryUntil = 0; owner = 'timeline'; initialized = true;
      if (next !== old) direction = next > old ? 1 : -1;
      target = manualClip(next, target, count, final); destination = target;
      write(next); schedule();
    };
    holdRef.current = () => { cancelInput(); entryUntil = 0; owner = 'timeline'; write(navigationProgress.current); schedule(); };
    const resize = new ResizeObserver(schedule); resize.observe(element); resize.observe(frame); resize.observe(wrapper); resize.observe(studioNode);
    // Exactly one wheel owner, scoped by the measured Editor cover interval.
    // Native scroll events never call accept() or drive().
    window.addEventListener('wheel', wheel, { passive: false });
    wrapper.addEventListener('touchstart', touchStart, { passive: true });
    wrapper.addEventListener('touchmove', touchMove, { passive: false });
    wrapper.addEventListener('touchend', touchEnd); wrapper.addEventListener('touchcancel', touchEnd);
    window.addEventListener('keydown', pageKey); window.addEventListener('pointerdown', scrollbarInput); window.addEventListener('pageshow', pageShown); window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', hash); window.addEventListener('popstate', restore); window.addEventListener('portfolio:chapter', chapter);
    media.addEventListener('change', schedule);
    wrapper.style.setProperty('--editor-studio-height', `${studioNode.offsetHeight}px`);
    const id = location.hash.slice(1), navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (aliases.includes(id) || (navigation?.type !== 'back_forward' && navigation?.type !== 'reload' && ['motion-studio','editing-journey','editing-process'].includes(id))) directChapter(id);
    else schedule();
    return () => { cancelAnimationFrame(raf); cancelInput();
      if (restorationBeforeLegacy !== null) history.scrollRestoration = restorationBeforeLegacy;
      studioNode.inert = studioWasInert; resize.disconnect(); seekRef.current = () => {}; holdRef.current = () => {};
      window.removeEventListener('wheel', wheel); wrapper.removeEventListener('touchstart', touchStart); wrapper.removeEventListener('touchmove', touchMove); wrapper.removeEventListener('touchend', touchEnd); wrapper.removeEventListener('touchcancel', touchEnd);
      window.removeEventListener('keydown', pageKey); window.removeEventListener('pointerdown', scrollbarInput); window.removeEventListener('pageshow', pageShown);
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); window.removeEventListener('hashchange', hash);
      window.removeEventListener('popstate', restore); window.removeEventListener('portfolio:chapter', chapter); media.removeEventListener('change', schedule); };
  }, []);
  function seek(p: number, final = false) { seekRef.current(p, final); }
  const palette = { '--left': editorEdits[0].left, '--right': editorEdits[0].right, '--left-ink': editorEdits[0].leftInk, '--right-ink': editorEdits[0].rightInk, '--accent': editorEdits[0].accent } as CSSProperties;
  return <section id="editing-journey" ref={region} className={styles.journey} aria-labelledby="journey-title" style={{ '--edits': count } as CSSProperties}>
    {aliases.map(id => <span key={id} id={id} className={styles.alias} aria-hidden="true" />)}
    <div ref={stage} className={styles.stage} style={palette} data-nav-tone="light" data-panel-state="waiting" data-edit-index="0" data-edit-settled="true" data-journey-progress="0.00000">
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
