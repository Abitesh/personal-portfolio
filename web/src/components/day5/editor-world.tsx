import { editing, editSteps } from '@/content/day5';
import { WorldReturn } from '@/components/world-return';
import { WorldEnd } from '@/components/worlds/world-end';
import { SceneHost } from './scene-host';
import { FilmPlayer } from './media';
import { EditTimeline } from './edit-timeline';
import styles from './editor.module.css';
import '../world-fullscreen.css';

export function EditorWorld() {
  return (
    <div className={`theme-editor ${styles.world}`}>
      <section className={styles.hero} id="motion-studio">
        <div className={styles.heroText}>
          <WorldReturn world="editor" />
          <p className="eyebrow"><span lang="ja">映像</span> / The Motion Studio</p>
          <h1 tabIndex={-1}>Every frame <em>tells a story.</em></h1>
          <p>Video editing, motion graphics and visual storytelling.</p>
          <div className={styles.links}><a href="#showreel">Showreel ↓</a><a href="#selected-edits">Selected edits ↓</a></div>
        </div>
        <SceneHost kind="studio" links={[
          { href: '#showreel', label: 'Main monitor' },
          { href: '#editing-timeline', label: 'Timeline monitor' },
          { href: '#selected-edits', label: 'Camera' },
        ]} />
      </section>
      <section className={styles.reel} id="showreel">
        <div>
          <p className="eyebrow">Video Editor / Showreel</p>
          <h2>The reel.</h2>
          <p>A selection of approved edits and motion work.</p>
        </div>
        <div className={styles.screen}>
          {editing.reel ? <FilmPlayer film={editing.reel} label="Showreel" /> :
            <div className={styles.poster}>
              <span>SHOWREEL</span>
              <p>Awaiting approved footage</p>
            </div>}
        </div>
      </section>
      <section className={styles.cut} id="editing-timeline">
        <div>
          <p className="eyebrow">Sequence design</p>
          <h2>Inside the cut.</h2>
          <p>Move the playhead to explore four decisions in a sample editing workflow.</p>
        </div>
        <EditTimeline />
      </section>
      <section className={styles.edits} id="selected-edits">
        <p className="eyebrow">Video archive</p>
        <h2>Selected edits.</h2>
        {editing.projects.length ? editing.projects.map(project => (
          <article className={styles.project} id={project.id} key={project.id}>
            <div><p className="eyebrow">{project.category}</p><h3>{project.title}</h3>
              <p>{project.context}</p><p>{project.objective}</p>
              <dl><div><dt>Role</dt><dd>{project.role}</dd></div><div><dt>Tools</dt><dd>{project.software.join(' · ')}</dd></div>
                {project.footage && <div><dt>Source footage</dt><dd>{project.footage}</dd></div>}
                <div><dt>Editing approach</dt><dd>{project.approach}</dd></div>
                {project.style && <div><dt>Visual style</dt><dd>{project.style}</dd></div>}
                {project.motion && <div><dt>Motion design</dt><dd>{project.motion}</dd></div>}
                {project.outcome && <div><dt>Outcome</dt><dd>{project.outcome}</dd></div>}
                <div><dt>Attribution and rights</dt><dd>{project.rights}</dd></div>
              </dl>
            </div>
            <div>{project.before && <FilmPlayer film={project.before} label="Source comparison" />}
              <FilmPlayer film={project.film} label={project.title} /></div>
          </article>
        )) : <div className={styles.emptyStrip}>
          <p>Approved edits and source comparisons will appear here with credits and case notes.</p>
        </div>}
      </section>
      <section className={styles.process} id="editing-process">
        <div><p className="eyebrow">An editing workflow</p><h2>From footage<br />to finish.</h2>
          <p>{editing.software.join(' · ')}</p></div>
        <ol>{editSteps.map(({ title, description }) => <li key={title}><strong>{title}</strong><p>{description}</p></li>)}</ol>
      </section>
      <div className={styles.ending}><WorldEnd world="editor" index="#selected-edits" title="Watch the next cut." />
        <a href="#showreel">Back to the showreel ↑</a></div>
    </div>
  );
}
