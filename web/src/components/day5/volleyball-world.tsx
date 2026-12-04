import { sportsStudies, volleyball } from '@/content/day5';
import { WorldReturn } from '@/components/world-return';
import { WorldEnd } from '@/components/worlds/world-end';
import { SceneHost } from './scene-host';
import { CourtRoles } from './court-roles';
import { MediaGallery } from './media';
import styles from './volleyball.module.css';
import '../world-fullscreen.css';

export function VolleyballWorld() {
  return (
    <div className={`theme-volleyball ${styles.world}`}>
      <section className={styles.hero} id="volleyball-intro">
        <div className={styles.intro}>
          <WorldReturn world="volleyball" />
          <p className="eyebrow"><span lang="ja">挑戦</span> / Volleyball</p>
          <h1 tabIndex={-1}>Beyond<br />the <em>net.</em></h1>
          <p className={styles.roleLine}>Outside Hitter <strong>No. 1</strong></p>
          <a href="#positions">Explore the positions ↓</a>
        </div>
        <SceneHost kind="court" links={[{ href: '#positions', label: '5–1 formation' }, { href: '#highlights', label: 'Highlights' }]} />
      </section>
      <section className={styles.positions} id="positions">
        <p className="eyebrow">Game plan / Indoor volleyball</p>
        <h2>Six on court.</h2>
        <p>Select a zone in this representative 5–1 rotation.</p>
        <CourtRoles />
      </section>
      <section className={styles.identity} id="outside-hitter">
        <div className={styles.jersey} aria-hidden="true"><span>1</span></div>
        <div>
          <p className="eyebrow">Playing identity / Jersey No. 1</p>
          <h2>Outside<br />Hitter.</h2>
          <p>My main role is Outside Hitter. I previously played setter.</p>
          <p>The role connects the first pass with the next attack. Outside hitters receive serve, transition into left-side approaches and take blocking assignments at the pin.</p>
        </div>
      </section>
      <section className={styles.journey} id="volleyball-journey">
        <h2>On the court.</h2>
        <ol>{volleyball.journey.map(item => <li key={item.title}><strong>{item.title}</strong><p>{item.description}</p></li>)}</ol>
      </section>
      <section className={styles.highlights} id="highlights">
        <p className="eyebrow">Sports archive</p>
        <h2>Between rallies.</h2>
        {volleyball.achievements.length > 0 && <ul>
          {volleyball.achievements.map(item => <li key={item.name}>{item.source ? <a href={item.source}>{item.name}</a> : item.name} · {item.context}</li>)}
        </ul>}
        {volleyball.highlights.length > 0 ? <MediaGallery items={volleyball.highlights} name="Approved volleyball highlights" /> :
          <><p>Match footage, team and training photographs, and verified competition notes are pending. These original court studies preview the gallery.</p>
            <MediaGallery items={sportsStudies} name="Illustrative court studies" /></>}
      </section>
      <div className={styles.ending}><WorldEnd world="volleyball" index="#highlights" title="See you at the net." /></div>
    </div>
  );
}
