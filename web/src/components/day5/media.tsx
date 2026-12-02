'use client';

import Image from 'next/image';
import { useId, useRef, useState } from 'react';
import type { ApprovedFilm, GalleryEntry } from '@/content/day5';
import styles from './media.module.css';

export function FilmPlayer({ film, label }: { film: ApprovedFilm; label: string }) {
  const [failed, setFailed] = useState(false);
  if ('external' in film) return <a href={film.external}>Watch {label} on the approved host ↗</a>;
  return (
    <div>
      {failed ? <p role="status">This video could not load. Please try again.</p> :
        <video controls playsInline preload="none" poster={film.poster} aria-label={label} onError={() => setFailed(true)}>
          {film.sources.map((source, index) => <source key={source.src} {...source}
            onError={index === film.sources.length - 1 ? () => setFailed(true) : undefined} />)}
          {film.captions && <track kind="captions" src={film.captions.src} label={film.captions.label}
            srcLang={film.captions.language} />}
        </video>
      }
      {failed && <button type="button" onClick={() => setFailed(false)}>Retry video</button>}
      {film.transcript && <details><summary>Transcript</summary><p>{film.transcript}</p></details>}
    </div>
  );
}

function GalleryArtwork({ item, inspect = false }: { item: GalleryEntry; inspect?: boolean }) {
  if ('image' in item) return <Image {...item.image} alt={item.image.alt} sizes={inspect ? '90vw' : '(max-width: 700px) 82vw, 40vw'} />;
  if ('film' in item) return inspect ? <FilmPlayer key={item.id} film={item.film} label={item.title} /> :
    <div className={styles.filmPoster} style={'poster' in item.film ? { backgroundImage: `url("${item.film.poster}")` } : undefined}><span>Video</span></div>;
  return <div className={`${styles.study} ${styles[item.study]}`} aria-hidden="true"><i /><b /><em /></div>;
}

export function MediaGallery({ items, name, fan = false }: { items: readonly GalleryEntry[]; name: string; fan?: boolean }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const heading = useId();
  if (items.length === 0) return null;
  const selected = items[index] ?? items[0];
  const step = (direction: number) => setIndex(current => (current + direction + items.length) % items.length);

  return (
    <div className={styles.gallery} aria-label={name}>
      <div className={fan ? `${styles.frames} ${styles.fan}` : styles.frames}>
        {items.map((item, i) => (
          <figure key={item.id}>
            <GalleryArtwork item={item} />
            <figcaption>
              <span><strong>{item.title}</strong><br />{item.caption}</span>
              <button type="button" aria-label={`Inspect ${item.title}`} onClick={event => {
                trigger.current = event.currentTarget;
                setIndex(i);
                dialog.current?.showModal();
                close.current?.focus();
              }}>Open ↗</button>
            </figcaption>
          </figure>
        ))}
      </div>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={heading}
        onClose={() => { dialog.current?.querySelector('video')?.pause(); trigger.current?.focus(); }}
        onKeyDown={event => {
          if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !(event.target instanceof HTMLVideoElement)) {
            event.preventDefault();
            step(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}>
        <div className={styles.dialogBar}><h3 id={heading}>{selected.title}</h3>
          <button ref={close} type="button" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <div className={styles.artwork}
          onTouchStart={event => { const touch = event.touches[0]; if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY }; }}
          onTouchCancel={() => { touchStart.current = null; }}
          onTouchEnd={event => {
            const start = touchStart.current;
            touchStart.current = null;
            const touch = event.changedTouches[0];
            if (!start || !touch || 'film' in selected) return;
            const dx = touch.clientX - start.x;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(touch.clientY - start.y)) step(dx > 0 ? -1 : 1);
          }}>
          <GalleryArtwork key={selected.id} item={selected} inspect />
        </div>
        <p>{selected.caption}</p>
        {items.length > 1 && <div className={styles.dialogBar}>
          <button type="button" onClick={() => step(-1)}>Previous</button>
          <span aria-live="polite">{index + 1} of {items.length}</span>
          <button type="button" onClick={() => step(1)}>Next</button>
        </div>}
      </dialog>
    </div>
  );
}
