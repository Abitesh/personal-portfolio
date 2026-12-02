'use client';

import { useEffect, useRef } from 'react';
import styles from './developer.module.css';

type Project = { id: string; name: string };

export function DeveloperWorkbench({ projects }: { projects: readonly Project[] }) {
  const panel = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    function openHashProject() {
      const project = projects.find(({ id }) => location.hash === '#' + id);
      if (project) openProject(project.id);
    }
    openHashProject();
    window.addEventListener('hashchange', openHashProject);
    return () => window.removeEventListener('hashchange', openHashProject);
  }, [projects]);

  useEffect(() => {
    const host = panel.current;
    if (!host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let released = false;
    let dispose: (() => void) | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      void import('./workbench-scene').then(({ mountWorkbench }) => {
        if (released) return;
        dispose = mountWorkbench(host, index => links.current[index]?.click());
      }).catch(() => {
        if (!released) host.dataset.scene = 'fallback';
      });
    }, { rootMargin: '160px' });
    observer.observe(host);
    return () => { released = true; observer.disconnect(); dispose?.(); };
  }, []);

  function openProject(id: string) {
    const target = document.getElementById(id);
    if (target instanceof HTMLDetailsElement) target.open = true;
  }

  return (
    <figure className={styles.workbench}>
      <div className={styles.workbenchView} ref={panel} data-scene="fallback" aria-hidden="true">
        <div className={styles.drawing}>
          <div><span>SNEAK-PEEK</span><i /><i /><i /></div>
          <div><span>LINKSHIP</span><i /><i /></div>
        </div>
      </div>
      <figcaption>
        <span>Interactive workstation</span>
        <div>
          {projects.map(({ id, name }, index) => (
            <a key={id} href={'#' + id} onClick={() => openProject(id)}
              ref={element => { links.current[index] = element; }}>{name} ↘</a>
          ))}
          <a href="#projects">Project index ↓</a>
        </div>
      </figcaption>
    </figure>
  );
}
