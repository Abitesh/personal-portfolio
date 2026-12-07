'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { damp, ringPose } from './developer-motion';
import { interests } from './developer-content';
import styles from './developer.module.css';

function cardTransform(card: DOMRect, portrait: DOMRect) {
  return `translate(${card.left-portrait.left}px,${card.top-portrait.top}px) scale(${card.width/portrait.width},${card.height/portrait.height})`;
}

// Replaceable, original field-study placeholders.
function Study({index}: {index: number}) {
  return <svg viewBox="0 0 100 128" aria-hidden="true">
    <rect width="100" height="128" fill={['#293d34','#79553c','#536a66','#344a55','#766e53'][index % 5]}/>
    <g stroke="#f3ebdd" fill="none" strokeWidth=".7" opacity=".85">
      {Array.from({length:7}, (_, j) => <rect key={j} x={12 + j * 3} y={22 + j * 4}
        width={76 - j * 6} height={78 - j * 8} rx={index % 3 === 0 ? 15 : 0}
        transform={`rotate(${(index % 2 ? 1 : -1) * j * 5} 50 61)`}/>)}
      <path d="M12 100L87 25M12 25L87 100" opacity=".4"/>
    </g>
    <text x="10" y="15" fontSize="8" fill="#f3ebdd">FIELD STUDY / {String(index+1).padStart(2,'0')}</text>
  </svg>;
}

export function InterestGallery() {
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<Array<HTMLButtonElement | null>>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const aim = useRef({angle:0, tilt:0});
  const angle = useRef(0);
  const drag = useRef<{x:number; angle:number} | null>(null);
  const movement = useRef<Animation | null>(null);
  const closing = useRef(false);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let frame = 0, last = 0, tilt = 0, visible = false;
    function wake() { if (visible && !frame) frame = requestAnimationFrame(paint); }
    function paint(now: number) {
      frame = 0;
      const dt = last ? now - last : 16;
      last = now;
      angle.current = damp(angle.current, aim.current.angle, dt, 120);
      tilt = damp(tilt, aim.current.tilt, dt, 120);
      const {clientWidth:w, clientHeight:h} = el!;
      cards.current.forEach((card, i) => {
        if (!card) return;
        const p = ringPose(i, interests.length, angle.current, w, h);
        card.style.setProperty('--ring-x', `${p.x}px`);
        card.style.setProperty('--ring-y', `${p.y + tilt * (p.depth - .5) * 22}px`);
        card.style.setProperty('--hover-x', `${p.x * .115}px`);
        card.style.setProperty('--hover-y', `${p.y * .115}px`);
        card.style.setProperty('--ring-scale', String(p.scale));
        card.style.setProperty('--ring-rotation', `${p.rotation}deg`);
        card.style.setProperty('--ring-tilt', `${tilt * 12}deg`);
        card.style.zIndex = String(Math.round(p.depth * 10));
      });
      if (angle.current !== aim.current.angle || tilt !== aim.current.tilt) wake();
    }
    const resize = new ResizeObserver(wake);
    resize.observe(el);
    const io = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) wake();
      else {cancelAnimationFrame(frame); frame = 0;}
    });
    io.observe(el);
    el.addEventListener('developer:ring', wake);
    return () => {cancelAnimationFrame(frame); resize.disconnect(); io.disconnect(); el.removeEventListener('developer:ring', wake);};
  }, []);

  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!expanded || !modal) return;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    const start = scrollY;
    html.style.overflow = 'hidden';
    modal.showModal();
    modal.dataset.closing = 'false';
    closeButton.current?.focus({preventScroll:true});
    return () => {
      movement.current?.cancel();
      modal.close();
      html.style.overflow = overflow;
      window.scrollTo({top:start,behavior:'instant'});
    };
  }, [expanded]);

  useLayoutEffect(() => {
    if (expanded) return;
    // The native dialog releases its background only after close. Restore
    // focus after that cleanup, including after an animated Escape.
    returnFocus.current?.focus({preventScroll:true});
    returnFocus.current = null;
  }, [expanded]);

  useLayoutEffect(() => {
    if (!expanded || selected === null || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const art = portrait.current;
    const source = cards.current[selected]?.querySelector('svg')?.getBoundingClientRect();
    const target = art?.getBoundingClientRect();
    if (!source || !target?.width) return;
    const motion = art?.animate([
      {transformOrigin:'top left', transform:cardTransform(source,target)},
      {transformOrigin:'top left', transform:'none'},
    ], {duration:470,easing:'cubic-bezier(.2,.75,.25,1)'});
    movement.current = motion ?? null;
    return () => motion?.cancel();
  }, [expanded, selected]);

  function wake() { root.current?.dispatchEvent(new Event('developer:ring')); }
  function select(index: number) { setSelected(index); setExpanded(true); }
  function close() {
    if (closing.current) return;
    const card = selected === null ? null : cards.current[selected];
    function finish() {
      closing.current = false;
      returnFocus.current = card;
      setExpanded(false);
    }
    const modal = dialog.current;
    const art = portrait.current;
    const source = card?.querySelector('svg')?.getBoundingClientRect();
    if (!modal || !art || !source || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    closing.current = true;
    modal.dataset.closing = 'true';
    const start = getComputedStyle(art).transform;
    movement.current?.cancel();
    const base = art.getBoundingClientRect();
    const returnMotion = art.animate([
      {transformOrigin:'top left', transform:start},
      {transformOrigin:'top left', transform:cardTransform(source,base)},
    ], {duration:360,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    movement.current = returnMotion;
    void returnMotion.finished.then(finish, () => {closing.current = false;});
  }
  const item = selected === null ? null : interests[selected];
  return <div className={styles.interestComposition} data-interest-gallery ref={root}
    onPointerMove={event => {
      if (expanded) return;
      if (drag.current) aim.current.angle = drag.current.angle + (event.clientX - drag.current.x) * .006;
      else if (event.pointerType === 'mouse' && matchMedia('(hover:hover)').matches) {
        const bounds = event.currentTarget.getBoundingClientRect();
        aim.current = {angle:((event.clientX-bounds.left)/bounds.width-.5)*.62, tilt:((event.clientY-bounds.top)/bounds.height-.5)*1.6};
      }
      wake();
    }}
    onPointerLeave={() => {if (!drag.current) {aim.current = {angle:0, tilt:0}; wake();}}}
    onPointerDown={event => {
      if (event.pointerType === 'touch' && !(event.target as Element).closest('button,a,dialog')) {
        drag.current={x:event.clientX, angle:angle.current};
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }}
    onPointerUp={() => {drag.current=null;}} onPointerCancel={() => {drag.current=null;}}
    onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (closing.current) {event.preventDefault(); return;}
      const focused = cards.current.indexOf(event.target as HTMLButtonElement);
      if (!expanded && focused < 0) return;
      event.preventDefault();
      const next = ((expanded ? selected ?? 0 : focused) + (event.key === 'ArrowRight' ? 1 : -1) + interests.length) % interests.length;
      if (expanded) setSelected(next); else cards.current[next]?.focus({preventScroll:true});
    }}>
    <div className={styles.interestCenter} aria-live="polite">
      <p className={styles.eyebrow}>技術</p>
      <h2>{item?.title ?? 'Technical Interests'}</h2>
      <p>{item?.description ?? 'Exploring the systems behind creative technology.'}</p>
      <small>{item?.tools ?? 'Select a field study to discover more.'}</small>
      {item && <button onClick={() => setSelected(null)}>All interests</button>}
      <a href="https://github.com/Abitesh">GitHub ↗</a>
    </div>
    <div className={styles.ring}>{interests.map((interest, i) => <button type="button"
      ref={el => {cards.current[i] = el;}} key={interest.title} aria-label={interest.title}
      aria-pressed={selected === i} onMouseDown={event => {
        event.preventDefault();
        event.currentTarget.focus({preventScroll:true});
      }} onClick={() => select(i)} className={styles.interestCard}>
      <Study index={i}/><span>{interest.title}</span>
    </button>)}</div>
    <dialog ref={dialog} className={styles.interestDialog} aria-labelledby="interest-selection"
      onClick={event => {if (event.target === event.currentTarget) close();}}
      onCancel={event => {event.preventDefault(); close();}}>
      {item && <div className={styles.interestPlate}>
        <button ref={closeButton} className={styles.close} onClick={close}>Close <span aria-hidden="true">×</span></button>
        <div ref={portrait} className={styles.interestPortrait}><Study index={selected!}/></div>
        <div><p className={styles.eyebrow}>Field study · placeholder</p><h2 id="interest-selection">{item.title}</h2>
          <p>{item.description}</p><small>{item.tools}</small>
          <nav aria-label="Browse interests">
            <button onClick={() => setSelected((selected! + interests.length - 1) % interests.length)}>← Previous</button>
            <button onClick={() => setSelected((selected! + 1) % interests.length)}>Next →</button>
          </nav>
        </div>
      </div>}
    </dialog>
  </div>;
}
