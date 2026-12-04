'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { editorEdits, type EditComposition } from '@/content/editor-journey';
import { clipProgress, journeyIndex, journeyProgress, layerTransform } from './journey-motion';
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

function Timeline({ index, select }: { index: number; select: (index: number) => void }) {
  return <div className={styles.timeline} role="group" aria-label="Editing journey timeline">
    <div className={styles.timelineHeader}><span>SEQUENCE / PORTFOLIO</span><span>{String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span></div>
    <div className={styles.tracks} style={{ '--clips': count } as CSSProperties}>
      <div className={styles.trackLabels}><span>SCROLL</span><span>V2 · Photo</span><span>V1 · Video</span></div>
      <div className={styles.trackBody}>
        <div className={styles.ruler} aria-hidden="true">{editorEdits.map((edit, i) => <span key={edit.id}>{String(i + 1).padStart(2, '0')}</span>)}</div>
        {['Photo', 'Edit'].map((layer, row) => <div className={styles.track} key={layer} data-track={row === 0 ? 'V2' : 'V1'}>{editorEdits.map((edit, i) => <button key={edit.id} type="button" aria-label={`${layer} ${i + 1}: ${edit.title}`} aria-pressed={index === i} style={{ '--clip-color': edit.accent } as CSSProperties} onClick={() => select(i)}>{row === 0 ? 'P' : 'E'}{String(i + 1).padStart(2, '0')}</button>)}</div>)}
        <div className={styles.playhead} aria-hidden="true" data-editor-playhead />
      </div>
    </div>
  </div>;
}

export function EditingJourney() {
  const region = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const current = useRef(0);
  const animations = useRef(new Map<HTMLElement, Animation>());
  const [index, setIndex] = useState(0);
  const [settled, setSettled] = useState(0);
  const [visible, setVisible] = useState(false);
  const [viewer, setViewer] = useState<EditComposition | null>(null);
  const [motionReduced, setMotionReduced] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const edit = editorEdits[index];
  const ready = settled === index;

  // Native scroll is authoritative; high-frequency playhead updates bypass React.
  useEffect(() => {
    const element = region.current, frame = stage.current;
    if (!element || !frame) return;
    let raf = 0;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setMotionReduced(media.matches);
    const sample = () => {
      raf = 0;
      const rect = element.getBoundingClientRect();
      const p = journeyProgress(rect.top, rect.height, frame.offsetHeight);
      const next = journeyIndex(p, count);
      frame.style.setProperty('--journey-progress', `${p * 100}%`);
      frame.dataset.journeyProgress = p.toFixed(5);
      if (current.current !== next) { current.current = next; setIndex(next); }
      const bounds = frame.getBoundingClientRect();
      setVisible(Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0) > bounds.height * .45);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(sample); };
    const resize = new ResizeObserver(schedule); resize.observe(element); resize.observe(frame);
    const hash = () => { if (aliases.includes(location.hash.slice(1))) { element.scrollIntoView({ block: 'start', behavior: 'instant' }); } schedule(); };
    window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', hash); window.addEventListener('popstate', schedule);
    media.addEventListener('change', syncMotion); const motionFrame = requestAnimationFrame(syncMotion); hash();
    return () => { cancelAnimationFrame(raf); cancelAnimationFrame(motionFrame); resize.disconnect(); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); window.removeEventListener('hashchange', hash); window.removeEventListener('popstate', schedule); media.removeEventListener('change', syncMotion); };
  }, []);

  // Sample interrupted layers before cancelling, then retarget the same elements.
  // Entrances always use the approved directions, regardless of scroll direction.
  useLayoutEffect(() => {
    const frame = stage.current;
    if (!frame) return;
    let live = true;
    const pending: Promise<unknown>[] = [];
    for (const node of frame.querySelectorAll<HTMLElement>('[data-journey-layer]')) {
      const kind = node.dataset.journeyLayer as 'photo' | 'video';
      const active = Number(node.dataset.editSlot) === index;
      const prior = animations.current.get(node);
      const computed = getComputedStyle(node);
      const opacity = Number(computed.opacity);
      const transform = computed.transform;
      prior?.cancel(); animations.current.delete(node);
      const wasVisible = opacity > .01;
      const end = active ? layerTransform(kind, 'rest') : layerTransform(kind, 'exit');
      node.style.transform = end; node.style.opacity = active ? '1' : '0';
      node.style.zIndex = active ? '2' : '1';
      if (motionReduced || instant() || (!active && !wasVisible)) continue;
      if (active && wasVisible && transform === 'matrix(1, 0, 0, 1, 0, 0)' && opacity === 1) continue;
      const start = active && !wasVisible ? layerTransform(kind, 'enter') : transform;
      const animation = node.animate([{ transform: start, opacity: wasVisible ? opacity : 0 }, { transform: end, opacity: active ? 1 : 0 }], { duration: active ? 560 : 380, easing: 'cubic-bezier(.22,.75,.25,1)' });
      animations.current.set(node, animation);
      pending.push(animation.finished.catch(() => undefined));
    }
    void Promise.all(pending).then(() => { if (live) setSettled(index); });
    return () => { live = false; };
  }, [index, motionReduced]);
  useEffect(() => { const running = animations.current; return () => { running.forEach(animation => animation.cancel()); running.clear(); }; }, []);

  function select(slot: number) {
    const element = region.current, frame = stage.current;
    if (!element || !frame) return;
    const start = scrollY + element.getBoundingClientRect().top;
    window.scrollTo({ top: start + clipProgress(slot, count) * Math.max(1, element.offsetHeight - frame.offsetHeight), behavior: 'instant' });
  }
  const palette = { '--left': edit.left, '--right': edit.right, '--left-ink': edit.leftInk, '--right-ink': edit.rightInk, '--accent': edit.accent } as CSSProperties;
  return <section id="editing-journey" ref={region} className={styles.journey} aria-labelledby="journey-title" style={{ '--edits': count } as CSSProperties}>
    {aliases.map(id => <span key={id} id={id} className={styles.alias} aria-hidden="true" />)}
    <div ref={stage} className={styles.stage} style={palette} data-nav-tone="light" data-edit-index={index} data-edit-settled={ready} data-journey-progress="0.00000">
      <div className={styles.left}>
        <div className={styles.leftHead}><p className="eyebrow">02 / VIDEO EDITOR</p><h2 id="journey-title">The Editing<br/>Journey</h2></div>
        <div className={styles.photoRegion}>{editorEdits.map((item, i) => <div key={item.id} className={styles.photoLayer} data-journey-layer="photo" data-edit-slot={i} aria-hidden={i !== index}>
          {item.photograph ? (Math.abs(i - index) <= 1 ? <Image src={item.photograph.src} alt={item.photograph.alt} fill sizes="(max-width: 700px) 40vw, 35vw" style={{ objectPosition: item.photograph.position }} /> : null) : <div className={styles.photoPlaceholder} role="img" aria-label={item.photoAlt}><span className={styles.photoMark} aria-hidden="true"/><span>PORTRAIT / {String(i + 1).padStart(2, '0')}</span><small>Photograph pending</small></div>}
        </div>)}</div>
        <div className={styles.leftFoot}><span>PERSONAL PERSPECTIVE</span><span>{String(index + 1).padStart(2, '0')} — {String(count).padStart(2, '0')}</span></div>
      </div>
      <div className={styles.right}>
        <div className={styles.rightHead}><span>映像 / MOTION WORK</span><span>PORTFOLIO SEQUENCE</span></div>
        <div className={styles.videoRegion}>{editorEdits.map((item, i) => <div key={item.id} data-journey-layer="video" data-edit-slot={i} className={styles.videoLayer} aria-hidden={i !== index}>
          <div className={styles.film} style={{ aspectRatio: item.aspectRatio, backgroundImage: `url("${item.preview.poster}")` }}>
            {i === index && ready && visible && !viewer && <Preview key={item.id} edit={item} reduced={motionReduced} />}
            {item.placeholder && <span className={styles.demoLabel}>Original demo · footage pending</span>}
          </div>
        </div>)}<button ref={trigger} className={styles.openFilm} type="button" aria-label={`Open full video: ${edit.title}`} onClick={() => setViewer(edit)}><span className={styles.openFilmLabel}>▶ &nbsp; View full edit</span></button></div>
        <div className={styles.metadata} data-text-ready={ready}><p className="eyebrow">EDIT {String(index + 1).padStart(2, '0')} / {edit.placeholder ? 'PROVISIONAL' : 'APPROVED'}</p><h3>{edit.title}</h3><p>{edit.description}</p></div>
        <Timeline index={index} select={select} />
      </div>
    </div>
    {viewer && <EditViewer edit={viewer} onClose={() => { setViewer(null); requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true })); }} />}
  </section>;
}
