'use client';

import { useEffect, useRef, useState } from 'react';
import { damp, dockInfluence, dockTransform, ringLayout } from './developer-motion';
import { interests } from './developer-content';
import styles from './developer.module.css';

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

function InterestCopy({index}: {index:number | null}) {
  const item = index === null ? null : interests[index];
  return <>
    <h2>{item?.title ?? 'Technical Interests'}</h2>
    <p>{item?.description ?? 'Select a field study to explore the techniques behind the projects.'}</p>
    {item && <small>{item.tools}</small>}
  </>;
}

export function InterestGallery({staticMode = false}: {staticMode?:boolean}) {
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const input = useRef<{x:number;y:number} | null>(null);
  const focusIndex = useRef<number | null>(null);
  const wake = useRef(() => {});
  const pointerCenter = useRef<{x:number;y:number} | null>(null);
  const [selection,setSelection] = useState<{current:number | null;previous:number | null;changed:boolean}>({
    current:null,previous:null,changed:false,
  });

  useEffect(() => {
    const panel = root.current;
    if (!panel) return;
    let layout = ringLayout(1,1,interests.length);
    let frame = 0;
    let last = 0;
    let showing = false;
    let layoutChanged = true;
    const levels = interests.map(() => 0);
    const surface = panel.closest<HTMLElement>('[data-technical-surface]');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    function schedule() {
      if (showing && !frame && !document.hidden) frame = requestAnimationFrame(paint);
    }
    function paint(now:number) {
      frame = 0;
      const dt = last ? now-last : 16;
      last = now;
      const enabled = !surface?.inert && !layout.compact && !staticMode && !reduce.matches;
      const point = enabled ? (focusIndex.current === null ? input.current : layout.cards[focusIndex.current]) : null;
      let moving = false;
      buttons.current.forEach((button,i) => {
        if (!button) return;
        const target = dockInfluence(layout,i,point);
        const level = damp(levels[i],target,dt,105);
        if (level !== levels[i] || layoutChanged) {
          const {x,y,rotation,scale} = dockTransform(layout,i,level);
          button.style.setProperty('--dock-position',`translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${rotation}deg)`);
          button.style.setProperty('--dock-scale',String(scale));
          button.style.zIndex = String(1+Math.round(level*30));
          button.dataset.dockScale = scale.toFixed(3);
          button.dataset.dockRotation = rotation.toFixed(2);
        }
        if (layoutChanged) {
          button.dataset.dockX = layout.cards[i].x.toFixed(3);
          button.dataset.dockY = layout.cards[i].y.toFixed(3);
        }
        levels[i] = level;
        moving ||= level !== target;
      });
      layoutChanged = false;
      if (moving) schedule();
      else last = 0;
    }
    const resize = new ResizeObserver(([entry]) => {
      layout = ringLayout(entry.contentRect.width,entry.contentRect.height,interests.length);
      panel.style.setProperty('--dock-card-width',`${layout.cardWidth}px`);
      panel.style.setProperty('--dock-center-width',`${layout.radius * 1.28}px`);
      panel.dataset.galleryCompact = String(layout.compact);
      pointerCenter.current = null;
      layoutChanged = true;
      schedule();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      showing = entry.isIntersecting;
      if (showing) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = last = 0;
        input.current = null;
        focusIndex.current = null;
      }
    });
    function phase() {
      input.current = null;
      pointerCenter.current = null;
      focusIndex.current = null;
      schedule();
    }
    wake.current = schedule;
    surface?.addEventListener('developer:gallery',phase);
    resize.observe(panel);
    intersection.observe(panel);
    document.addEventListener('visibilitychange',schedule);
    reduce.addEventListener('change',schedule);
    return () => {
      cancelAnimationFrame(frame);
      surface?.removeEventListener('developer:gallery',phase);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange',schedule);
      reduce.removeEventListener('change',schedule);
      wake.current = () => {};
    };
  }, [staticMode]);

  function choose(index:number) {
    setSelection(state => state.current === index ? state : {current:index,previous:state.current,changed:true});
  }

  return <div ref={root} className={styles.interestComposition} data-interest-gallery data-static-gallery={staticMode ? 'true' : undefined}
    onPointerMove={event => {
      if (staticMode || event.pointerType !== 'mouse' || event.currentTarget.closest<HTMLElement>('[inert]')) return;
      focusIndex.current = null;
      if (!pointerCenter.current) {
        const bounds = event.currentTarget.getBoundingClientRect();
        pointerCenter.current = {x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2};
      }
      input.current = {x:event.clientX-pointerCenter.current.x,y:event.clientY-pointerCenter.current.y};
      wake.current();
    }}
    onPointerLeave={() => {input.current=null;pointerCenter.current=null;wake.current();}}>
    <div className={styles.interestCenter}>
      <p className={styles.eyebrow}>技術</p>
      <div className={styles.interestInformation} aria-live="polite" aria-atomic="true">
        {selection.changed && <div key={`out-${selection.current}`} className={styles.interestPrevious} aria-hidden="true" inert>
          <InterestCopy index={selection.previous}/>
        </div>}
        <div key={selection.current ?? 'intro'} data-interest-copy className={selection.changed ? styles.interestCurrent : ''}>
          <InterestCopy index={selection.current}/>
        </div>
      </div>
      <a href="https://github.com/Abitesh">GitHub ↗</a>
    </div>
    <div className={styles.ring} aria-label="Technical interest cards">
      {interests.map((interest,i) => <button type="button" ref={el => {buttons.current[i] = el;}} key={interest.title}
        className={styles.interestCard} data-interest-card={i} aria-label={interest.title}
        aria-pressed={selection.current === i} onClick={() => choose(i)}
        onFocus={event => {if(event.currentTarget.matches(':focus-visible')) {focusIndex.current=i;wake.current();}}}
        onBlur={() => {if(focusIndex.current===i) {focusIndex.current=null;wake.current();}}}
        onKeyDown={event => {
          const direction = event.key==='ArrowRight' ? 1 : event.key==='ArrowLeft' ? -1 : 0;
          if (!direction) return;
          event.preventDefault();
          buttons.current[(i+direction+interests.length)%interests.length]?.focus({preventScroll:true});
        }}>
        <span className={styles.interestArrival}>
          <span className={styles.interestMagnify}>
            <Study index={i}/><span className={styles.interestCaption}>{interest.title}</span>
          </span>
        </span>
      </button>)}
    </div>
  </div>;
}
