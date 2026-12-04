import { editing, editSteps } from '@/content/day5';
import { WorldEnd } from '@/components/worlds/world-end';
import { SceneHost } from './scene-host';
import { EditorIntro } from './editor-intro';
import { EditingJourney } from './editing-journey';
import { EditorContact } from './editor-contact';
import styles from './editor.module.css';
import '../world-fullscreen.css';

export function EditorWorld() {
  return (
    <div className={`theme-editor ${styles.world}`}>
      <section className={styles.hero} id="motion-studio">
        <EditorIntro />
        <SceneHost kind="studio" hideLinks links={[
          { href: '#editing-journey', label: 'Main monitor' },
          { href: '#editing-timeline', label: 'Timeline monitor' },
          { href: '#selected-edits', label: 'Camera' },
        ]} />
      </section>
      <EditingJourney />
      <section className={styles.process} id="editing-process">
        <div><p className="eyebrow">An editing workflow</p><h2>From footage<br />to finish.</h2>
          <p>{editing.software.join(' · ')}</p></div>
        <ol>{editSteps.map(({ title, description }) => <li key={title}><strong>{title}</strong><p>{description}</p></li>)}</ol>
      </section>
      <EditorContact />
      <div className={styles.ending}><WorldEnd world="editor" index="#editing-journey" title="Watch the next cut." /></div>
    </div>
  );
}
