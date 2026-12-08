'use client';

import type { CSSProperties } from 'react';
import { pages } from '@/content/about';
import { Photo } from './about-art';
import { bookReturn, spreadStops } from './about-motion';
import styles from './about.module.css';

function Page({ index }: { index: number }) {
  const page = pages[index];
  return <div className={styles.albumPage} data-memory-page={index + 1}>
    <small>CHILDHOOD / {page.title}</small>
    <div className={styles.memoryRows}>
      {page.memories.map(({ photo, text }) => <article key={photo.id} data-memory-row>
        <Photo photo={photo} eager/>
        <p>{text}</p>
      </article>)}
    </div>
  </div>;
}

type BookProps = {
  open: boolean;
  spread: number;
  turningFrom: number;
  enhanced: boolean;
  jump: (distance: number) => void;
};

export function Book({ open, spread, turningFrom, enhanced, jump }: BookProps) {
  if (!enhanced) {
    return <div className={styles.staticAlbum}>
      {spreadStops.map((at, index) => <div className={styles.spread} key={at}>
        <Page index={index * 2}/><Page index={index * 2 + 1}/>
      </div>)}
    </div>;
  }
  const turning = turningFrom >= 0;
  const left = (turning ? turningFrom : spread) * 2;
  const right = (turning ? turningFrom + 1 : spread) * 2 + 1;
  function next() {
    jump(spread === 2 ? bookReturn + .03 : spreadStops[spread + 1]);
  }
  function previous() {
    if (spread > 0) jump(spreadStops[spread - 1]);
  }
  return <div className={styles.bookScene} data-book-open={open} data-spread={spread + 1}>
    <div className={styles.bookShadow} aria-hidden="true"/>
    <div className={styles.album} aria-label="Childhood album" onKeyDown={event => {
      if (!open || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
      event.preventDefault();
      if (event.key === 'ArrowRight') next();
      else previous();
    }}>
      <div className={styles.spread} data-book-spread={spread + 1} inert={!open || turning}>
        <Page index={left}/><Page index={right}/>
      </div>
      <div className={styles.bookBlock} aria-hidden="true"/>
      <div className={styles.bookLid}>
        <button type="button" className={styles.bookCover} onClick={() => jump(spreadStops[0])}
          aria-label="Open childhood memory book" inert={open}>
          <span lang="ja">私の物語</span><strong>Childhood</strong><small>THE MEMORY ALBUM</small><span>01 — 06</span>
        </button>
        <div className={styles.coverLining} aria-hidden="true"/>
      </div>
      {turning && <div className={styles.turnLeaf} data-turning-leaf aria-hidden="true" inert>
        <LeafSegment segment={0} front={left + 1} back={right - 1}/>
      </div>}
      <div className={styles.binding}/>
      <div className={styles.bookControls} inert={!open || turning}>
        <button disabled={!spread} onClick={previous}>← Previous</button>
        <span aria-live="polite">{spread + 1} / 3</span>
        <button onClick={next}>{spread === 2 ? 'Close book' : 'Next →'}</button>
      </div>
    </div>
  </div>;
}

// Each smaller section hinges on the previous one. Front and back share the
// same spine and carry complementary sections of the two printed page faces.
function LeafSegment({segment, front, back}: {segment: number; front: number; back: number}) {
  return <div className={styles.leafSegment} style={{
    '--front-offset': `${-segment * 100}%`,
    '--back-offset': `${-(2 - segment) * 100}%`,
    '--paper-shade': 1 - segment * .22,
  } as CSSProperties}>
    <div className={styles.leafFace}><Page index={front}/></div>
    <div className={styles.leafBack}><Page index={back}/></div>
    {segment < 2 && <LeafSegment segment={segment + 1} front={front} back={back}/>}
  </div>;
}
