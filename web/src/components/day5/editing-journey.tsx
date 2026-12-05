'use client';

import { useEffect, useRef, useState, Fragment, type CSSProperties, type PointerEvent } from 'react';
import Image from 'next/image';
import { editorEdits, type EditComposition } from '@/content/editor-journey';
import { advanceJourney, characterProgress, clipProgress, journeyProgress, layerTransform, mixHex, rulerProgress, clamp01, type JourneyMotion } from './journey-motion';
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


function Timeline({ index, select, seek, progress }: { index: number; select: (index: number) => void; seek: (progress: number) => void; progress: () => number }) {
  const body = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; offset: number } | null>(null);
  function cancel() {
    const drag = gesture.current;
    gesture.current = null;
    if (drag && body.current?.hasPointerCapture(drag.id)) body.current.releasePointerCapture(drag.id);
  }
  useEffect(() => {
    const stop = () => {
      const drag = gesture.current;
      gesture.current = null;
      if (drag && body.current?.hasPointerCapture(drag.id)) body.current.releasePointerCapture(drag.id);
    };
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('popstate', stop);
    window.addEventListener('hashchange', stop);
    window.addEventListener('blur', stop);
    return () => { window.removeEventListener('wheel', stop); window.removeEventListener('popstate', stop); window.removeEventListener('hashchange', stop); window.removeEventListener('blur', stop); };
  }, []);
  function seekPointer(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    seek(rulerProgress(event.clientX - drag.offset, bounds.left, bounds.width));
  }
  return <div className={styles.timeline} role="group" aria-label="Editing journey timeline">
    <div className={styles.timelineHeader}><span>SEQUENCE / PORTFOLIO</span><span>{String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span></div>
    <div className={styles.tracks} style={{ '--clips': count } as CSSProperties}>
      <div className={styles.trackLabels}><span>SCROLL</span><span>V2 · Photo</span><span>V1 · Video</span></div>
      <div ref={body} className={styles.trackBody} onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
        const target = event.target.closest('[data-editor-ruler], [data-editor-playhead]');
        if (!target) return;
        event.preventDefault();
        const bounds = event.currentTarget.getBoundingClientRect();
        gesture.current = { id: event.pointerId, offset: target === head.current ? event.clientX - bounds.left - progress() * bounds.width : 0 };
        head.current?.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        seekPointer(event);
      }} onPointerMove={seekPointer} onPointerUp={event => {
        if (gesture.current?.id !== event.pointerId) return;
        seekPointer(event); cancel();
      }} onPointerCancel={event => { if (gesture.current?.id === event.pointerId) cancel(); }}
      onLostPointerCapture={event => { if (gesture.current?.id === event.pointerId) gesture.current = null; }}>
        <div className={styles.ruler} data-editor-ruler aria-hidden="true">{editorEdits.map((edit, i) => <span key={edit.id}>{String(i + 1).padStart(2, '0')}</span>)}</div>
        {['Photo', 'Edit'].map((layer, row) => <div className={styles.track} key={layer} data-track={row === 0 ? 'V2' : 'V1'}>{editorEdits.map((edit, i) => <button key={edit.id} type="button" aria-label={`${layer} ${i + 1}: ${edit.title}`} aria-pressed={index === i} style={{ '--clip-color': edit.accent } as CSSProperties} onClick={() => select(i)}>{row === 0 ? 'P' : 'E'}{String(i + 1).padStart(2, '0')}</button>)}</div>)}
        <div ref={head} className={styles.playhead} data-editor-playhead role="slider" tabIndex={0} aria-label="Editing journey progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} aria-orientation="horizontal" onKeyDown={event => {
          const steps: Record<string, number> = { ArrowLeft: -.01, ArrowDown: -.01, ArrowRight: .01, ArrowUp: .01, PageDown: -.1, PageUp: .1 };
          if (event.key !== 'Home' && event.key !== 'End' && !(event.key in steps)) return;
          event.preventDefault(); cancel();
          seek(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : clamp01(progress() + steps[event.key]));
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

// The same sampled pose drives every layer; no element owns a wall-clock animation.
function paint(frame: HTMLDivElement, sample: JourneyMotion) {
  const { pose, lower, upper, paletteMix, progress } = sample;
  const a = editorEdits[lower], b = editorEdits[upper];
  for (const [key, from, to] of [['left', a.left, b.left], ['right', a.right, b.right], ['left-ink', a.leftInk, b.leftInk], ['right-ink', a.rightInk, b.rightInk], ['accent', a.accent, b.accent]]) frame.style.setProperty(`--${key}`, mixHex(from, to, paletteMix));
  frame.style.setProperty('--journey-progress', `${progress * 100}%`);
  frame.dataset.journeyProgress = progress.toFixed(5);
  frame.dataset.journeyDirection = String(sample.direction);
  frame.dataset.editIndex = String(pose.slot);
  frame.dataset.editSettled = String(pose.stable);
  frame.dataset.headingProgress = pose.headingProgress.toFixed(4);
  frame.dataset.titleProgress = pose.titleProgress.toFixed(4);
  frame.dataset.descriptionProgress = pose.descriptionProgress.toFixed(4);
  for (const node of frame.querySelectorAll<HTMLElement>('[data-journey-layer]')) {
    const active = Number(node.dataset.editSlot) === pose.slot;
    const kind = node.dataset.journeyLayer === 'photo' ? 'photo' : 'video';
    node.style.opacity = active ? String(pose.mediaOpacity) : '0';
    node.style.transform = active ? layerTransform(kind, pose) : 'none';
    node.setAttribute('aria-hidden', String(!active || pose.mediaOpacity === 0));
  }
  for (const node of frame.querySelectorAll<HTMLElement>('[data-photo-heading]')) {
    const active = Number(node.dataset.photoHeading) === pose.slot;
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
  head?.setAttribute('aria-valuetext', `${Math.round(progress * 100)}%, ${editorEdits[pose.slot].title}`);
  const open = frame.querySelector<HTMLElement>('[data-editor-open]');
  if (open) open.style.visibility = pose.mediaOpacity > .05 ? 'visible' : 'hidden';
}

export function EditingJourney() {
  const region = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const motion = useRef<JourneyMotion | null>(null);
  const [status, setStatus] = useState({ index: 0, ready: true, visible: false, reduced: false });
  const previousStatus = useRef(status);
  const [viewer, setViewer] = useState<EditComposition | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { index, ready, visible, reduced } = status;
  const edit = editorEdits[index];

  useEffect(() => {
    const element = region.current, frame = stage.current;
    if (!element || !frame) return;
    let raf = 0;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sample = () => {
      raf = 0;
      const rect = element.getBoundingClientRect();
      const p = journeyProgress(rect.top, rect.height, frame.offsetHeight);
      const old = previousStatus.current;
      const prior = motion.current;
      const next = advanceJourney(prior, p, count, media.matches);
      motion.current = next;
      if (!prior || prior.progress !== p || old.reduced !== media.matches) paint(frame, next);
      const bounds = frame.getBoundingClientRect();
      const onScreen = Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0) > bounds.height * .45;
      const state = { index: next.pose.slot, ready: next.pose.stable, visible: onScreen, reduced: media.matches };
      if (old.index !== state.index || old.ready !== state.ready || old.visible !== state.visible || old.reduced !== state.reduced) {
        previousStatus.current = state; setStatus(state);
      }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(sample); };
    const resize = new ResizeObserver(schedule); resize.observe(element); resize.observe(frame);
    const hash = () => { if (aliases.includes(location.hash.slice(1))) { element.scrollIntoView({ block: 'start', behavior: 'instant' }); } schedule(); };
    window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', hash); window.addEventListener('popstate', schedule);
    media.addEventListener('change', schedule); hash();
    return () => { cancelAnimationFrame(raf); resize.disconnect(); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); window.removeEventListener('hashchange', hash); window.removeEventListener('popstate', schedule); media.removeEventListener('change', schedule); };
  }, []);

  function seek(p: number) {
    const element = region.current, frame = stage.current;
    if (!element || !frame) return;
    const rect = element.getBoundingClientRect();
    // The native scroll observer is the only writer of rendered progress.
    window.scrollTo({ top: scrollY + rect.top + clamp01(p) * Math.max(1, rect.height - frame.offsetHeight), behavior: 'instant' });
  }
  const palette = { '--left': editorEdits[0].left, '--right': editorEdits[0].right, '--left-ink': editorEdits[0].leftInk, '--right-ink': editorEdits[0].rightInk, '--accent': editorEdits[0].accent } as CSSProperties;
  return <section id="editing-journey" ref={region} className={styles.journey} aria-labelledby="journey-title" style={{ '--edits': count } as CSSProperties}>
    {aliases.map(id => <span key={id} id={id} className={styles.alias} aria-hidden="true" />)}
    <div ref={stage} className={styles.stage} style={palette} data-nav-tone="light" data-edit-index="0" data-edit-settled="true" data-journey-progress="0.00000">
      <div className={styles.left}>
        <div className={styles.leftHead}><p className="eyebrow" id="journey-title">THE EDITING JOURNEY</p><div className={styles.headingStack}>{editorEdits.map((item, i) => <h2 key={item.id} data-photo-heading={i} aria-hidden={i !== 0} aria-label={item.photoHeading}><HeadingLetters text={item.photoHeading} /></h2>)}</div></div>
        <div className={styles.photoRegion}>{editorEdits.map((item, i) => <div key={item.id} className={styles.photoLayer} data-journey-layer="photo" data-edit-slot={i} aria-hidden={i !== 0}><Cutout edit={item} slot={i} /></div>)}</div>
        <div className={styles.leftFoot}><span>PERSONAL PERSPECTIVE</span><span>{String(index + 1).padStart(2, '0')} — {String(count).padStart(2, '0')}</span></div>
      </div>
      <div className={styles.right}>
        <div className={styles.rightHead}><span>映像 / MOTION WORK</span><span>PORTFOLIO SEQUENCE</span></div>
        <div className={styles.videoRegion}>{editorEdits.map((item, i) => <div key={item.id} data-journey-layer="video" data-edit-slot={i} className={styles.videoLayer} aria-hidden={i !== 0}>
          <div className={styles.film} style={{ aspectRatio: item.aspectRatio, backgroundImage: `url("${item.preview.poster}")` }}>
            {i === index && ready && visible && !viewer && <Preview key={item.id} edit={item} reduced={reduced} />}
            {item.placeholder && <span className={styles.demoLabel}>Original demo · footage pending</span>}
          </div>
        </div>)}<button ref={trigger} data-editor-open className={styles.openFilm} type="button" aria-label={`Open full video: ${edit.title}`} onClick={() => setViewer(editorEdits[motion.current?.pose.slot ?? index])}><span className={styles.openFilmLabel}>▶ &nbsp; View full edit</span></button></div>
        <div className={styles.metadata}>{editorEdits.map((item, i) => <div key={item.id} className={styles.metadataLayer} data-edit-metadata={i} aria-hidden={i !== 0}><p data-video-title className="eyebrow">EDIT {String(i + 1).padStart(2, '0')} / {item.placeholder ? 'PROVISIONAL' : 'APPROVED'}</p><h3 data-video-title>{item.title}</h3><p data-video-description>{item.description}</p></div>)}</div>
        <Timeline index={index} select={slot => seek(clipProgress(slot, count))} seek={seek} progress={() => { const rect = region.current?.getBoundingClientRect(); return rect && stage.current ? journeyProgress(rect.top, rect.height, stage.current.offsetHeight) : motion.current?.progress ?? 0; }} />
      </div>
    </div>
    {viewer && <EditViewer edit={viewer} onClose={() => { setViewer(null); requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true })); }} />}
  </section>;
}
