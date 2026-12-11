'use client';

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { exhibitions } from './developer-content';
import { DeveloperArtwork, useDeveloperMedia } from './developer-media';
import styles from './developer.module.css';

function ProjectMedia({index}: {index: number}) {
  const {entry, name} = exhibitions[index];
  const media = useDeveloperMedia()[`project-0${index + 1}.webp`];
  if (!entry) return <div className={styles.mediaRail}><figure data-media-kind="text">
    <strong>Exhibition reserved</strong><figcaption>Project media pending.</figcaption>
  </figure></div>;
  return <div className={styles.mediaRail} data-project-media={index}>
    <figure data-media-kind={media ? 'image' : 'text'} data-architecture-diagram style={{'--media': 0} as CSSProperties} className={media ? styles.architectureFigure : styles.mediaStudy}>
      <DeveloperArtwork asset={media} alt={`${name} architecture diagram`} enlarge fallback={<><span>ARCHITECTURE / 01</span><strong>Architecture diagram</strong><p>Approved illustration unavailable in this preview.</p></>}/>
      <figcaption>Architecture study · GitDiagram · private review</figcaption>
    </figure>
    {entry.architecture.map((step, i) =>
    <figure key={step.name} data-media-kind="text" style={{'--media': i+1} as CSSProperties} className={styles.mediaStudy}>
      <span>TECHNICAL STUDY / 0{i + 2}</span><strong>{step.name}</strong><p>{step.description}</p>
    </figure>)}
  </div>;
}

function ProjectNotes({index}: {index: number}) {
  const {entry} = exhibitions[index];
  if (!entry) return null;
  return <div className={styles.projectNotes}>
    <h3>{entry.question}</h3>
    <ol>{entry.architecture.map(step => <li key={step.name}><strong>{step.name}</strong> — {step.description}</li>)}</ol>
    <dl>{[
      ['Stack', entry.project.stack], ['Status', entry.status], ['Engineering decision', entry.decision],
      ['Challenge', entry.challenge], ['Evidence', entry.evidence],
      ['Credit', entry.credit],
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </div>;
}

function ProjectCopy({index, animated=false}: {index: number; animated?: boolean}) {
  const {name, entry} = exhibitions[index];
  return <>
    <h2 id={animated ? 'developer-project-title' : undefined} aria-label={name}>
      {animated ? name.split(' ').map((word, wordIndex, words) => <span key={wordIndex} className={styles.titleWord} aria-hidden="true">
        {Array.from(word).map((letter, i) => <span className={styles.titleLetter} key={i} style={{
          '--letter': words.slice(0, wordIndex).join('').length + i,
        } as CSSProperties}>{letter}</span>)}
      </span>) : name}
    </h2>
    <div className={styles.projectDescription}>
      <p>{entry?.project.description ?? 'Reserved exhibition position. Final project content is pending owner confirmation.'}</p>
      {entry?.project.repo && <a href={entry.project.repo}>Read the public repository ↗</a>}
    </div>
  </>;
}

export function ProjectText({index}: {index: number}) {
  return <><ProjectCopy index={index}/><ProjectMedia index={index}/><ProjectNotes index={index}/></>;
}

export function ProjectDetail({index, paper, close, closing}: {index: number; paper?: string; close: () => void; closing: boolean}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    button.current?.focus({preventScroll:true});
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} className={styles.projectDialog} data-side={exhibitions[index].side}
    data-closing={String(closing)} aria-labelledby="developer-project-title"
    style={{'--project-paper':paper ? `url("${paper}")` : 'none'} as CSSProperties}
    onCancel={event => {event.preventDefault(); close();}}>
    <button ref={button} className={styles.close} onClick={close}>Close <span aria-hidden="true">×</span></button>
    <div className={styles.detailLayout}>
      <div className={styles.detailCopy}>
        <ProjectCopy index={index} animated/>
        {exhibitions[index].entry && <details><summary>Technical notes</summary><ProjectNotes index={index}/></details>}
      </div>
      <ProjectMedia index={index}/>
    </div>
  </dialog>;
}
