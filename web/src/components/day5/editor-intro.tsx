'use client';
import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { WorldReturn } from '@/components/world-return';
import styles from './editing-journey.module.css';
import editor from './editor.module.css';

function Letters({ text, delay }: { text: string; delay: number }) {
  let index = 0;
  return <span aria-hidden="true">{text.split(' ').map((word, i) => <Fragment key={i}>{i > 0 && ' '}<span className={styles.word}>{Array.from(word).map((char, j) => <span key={j} className={styles.letter} style={{ '--delay': `${delay + index++ * .032}s` } as CSSProperties}>{char}</span>)}</span></Fragment>)}</span>;
}
export function EditorIntro() {
  const node = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const element = node.current;
    if (!element) return;
    const check = () => {
      const rect = element.getBoundingClientRect();
      const foreground = document.getElementById('editing-journey')?.getBoundingClientRect();
      // IntersectionObserver alone sees the sticky Studio even behind the Journey.
      if (rect.bottom <= 0 || rect.top >= innerHeight || (foreground && foreground.top < innerHeight * .5)) return;
      setEntered(true); observer.disconnect(); window.removeEventListener('scroll', check);
    };
    const observer = new IntersectionObserver(check, { threshold: .1 });
    observer.observe(element);
    window.addEventListener('scroll', check, { passive: true });
    check();
    return () => { observer.disconnect(); window.removeEventListener('scroll', check); };
  }, []);
  return <div ref={node} className={`${editor.heroText} ${styles.intro}`} data-editor-intro={entered ? 'entered' : 'waiting'}>
    <WorldReturn world="editor" />
    <p className={`eyebrow ${styles.introLabel}`}><span lang="ja">映像</span> / The Motion Studio</p>
    <h1 tabIndex={-1} aria-label="Every frame tells a story."><Letters text="EVERY FRAME" delay={.36} /><em><Letters text="tells a story." delay={1.2} /></em></h1>
    <p className={styles.introDescription}>Video editing, motion graphics and visual storytelling.</p>
  </div>;
}
