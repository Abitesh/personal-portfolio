'use client';

import Image from 'next/image';
import { useId, useRef, useState } from 'react';
import type { DesignMedia } from '@/content/day4';
import styles from './designer.module.css';
import { DesignerImage } from './designer-image';

export function InkStudy({ study }: { study: 'rhythm' | 'halftone' }) {
  return (
    <div className={`${styles.study} ${study === 'rhythm' ? styles.rhythm : styles.halftone}`} aria-hidden="true">
      <i /><i /><i /><i />
    </div>
  );
}

function Artwork({ item }: { item: DesignMedia }) {
  if (!item.study && item.src.startsWith('/designer-media/')) return <div className={styles.processArtwork}><DesignerImage src={item.src} alt={item.alt} className={styles.introArtwork} fallback={<span>Artwork unavailable</span>} /></div>;
  return item.study ? <InkStudy study={item.study} /> : <Image src={item.src} width={item.width} height={item.height}
    alt={item.alt} sizes="(max-width: 700px) 90vw, 760px" />;
}

export function Gallery({ items, name }: { items: readonly DesignMedia[]; name: string }) {
  const [selected, setSelected] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  if (!items.length) return null;
  const current = items[selected] ?? items[0];

  function turn(direction: number) {
    setSelected(index => (index + direction + items.length) % items.length);
  }

  return (
    <div aria-label={name} className={styles.gallery}>
      {items.map((item, index) => (
        <figure key={item.id}>
          <Artwork item={item} />
          <figcaption>
            <strong>{item.title}</strong>
            <button type="button" aria-label={`Enlarge ${item.title}`} onClick={event => {
              opener.current = event.currentTarget;
              setSelected(index);
              dialog.current?.showModal();
              close.current?.focus();
            }}>Enlarge ↗</button>
            <p>{item.caption}</p>
          </figcaption>
        </figure>
      ))}
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
        onClose={() => opener.current?.focus()}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            turn(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}>
        <div className={styles.dialogControls}>
          <h3 id={titleId}>{current.title}</h3>
          <button ref={close} type="button" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <div className={styles.dialogArt}><Artwork item={current} /></div>
        <p>{current.caption}</p>
        {items.length > 1 && <div className={styles.dialogControls}>
          <button type="button" onClick={() => turn(-1)}>Previous</button>
          <span aria-live="polite">{selected + 1} / {items.length}</span>
          <button type="button" onClick={() => turn(1)}>Next</button>
        </div>}
      </dialog>
    </div>
  );
}
