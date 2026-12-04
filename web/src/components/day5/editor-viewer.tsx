'use client';
import { useEffect, useRef, useState } from 'react';
import type { EditComposition } from '@/content/editor-journey';
import { FilmPlayer } from './media';
import styles from './editing-journey.module.css';

export function EditViewer({ edit, onClose }: { edit: EditComposition; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const element = dialog.current;
    const html = document.documentElement;
    const body = document.body;
    const overflow = html.style.overflow, bodyOverflow = body.style.overflow;
    const y = scrollY;
    html.style.overflow = 'hidden'; body.style.overflow = 'hidden';
    element?.showModal(); close.current?.focus({ preventScroll: true });
    return () => { element?.querySelector('video')?.pause(); html.style.overflow = overflow; body.style.overflow = bodyOverflow; window.scrollTo({ top: y, behavior: 'instant' }); };
  }, []);
  const film = edit.full;
  return <dialog ref={dialog} className={styles.viewer} aria-labelledby="edit-viewer-title" onClose={onClose} onCancel={event => { event.preventDefault(); dialog.current?.close(); }}>
    <div className={styles.viewerBar}><div><p className="eyebrow">{edit.placeholder ? 'Demonstration viewer' : 'Full edit'}</p><h2 id="edit-viewer-title">{edit.title}</h2></div><button ref={close} type="button" onClick={() => dialog.current?.close()}>Close ×</button></div>
    <div className={styles.viewerMedia}>
      {'external' in film ? <FilmPlayer film={film} label={edit.title} /> : <>
        {!failed && <video key={attempt} controls autoPlay playsInline preload="metadata" poster={film.poster} aria-label={`Full video: ${edit.title}`} onLoadedData={() => setLoading(false)} onError={() => { setLoading(false); setFailed(true); }}>
          {film.sources.map((source,i) => <source key={source.src} {...source} onError={i === film.sources.length - 1 ? () => { setLoading(false); setFailed(true); } : undefined} />)}
          {film.captions && <track kind="captions" src={film.captions.src} label={film.captions.label} srcLang={film.captions.language} />}
        </video>}
        {loading && !failed && <p role="status">Loading video…</p>}
        {failed && <div role="status"><p>Video could not load.</p><button type="button" onClick={() => { setAttempt(v => v + 1); setFailed(false); setLoading(true); }}>Retry video</button></div>}
      </>}
    </div>
    <div className={styles.viewerNotes}><p>{edit.placeholder ? 'Original abstract demonstration media. Your actual edit has not been supplied.' : edit.description}</p>{'transcript' in film && film.transcript && <details><summary>Transcript</summary><p>{film.transcript}</p></details>}{edit.project && <details><summary>Project notes and credits</summary><p>{edit.project.objective}</p><p>{edit.project.role} · {edit.project.software.join(' · ')}</p><p>{edit.project.approach}</p><p>{edit.project.rights}</p>{edit.project.before && <FilmPlayer film={edit.project.before} label="Source comparison" />}</details>}</div>
  </dialog>;
}
