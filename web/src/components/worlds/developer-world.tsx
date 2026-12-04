import Link from 'next/link';
import { profile } from '@/content/portfolio';
import { caseStudies } from '@/content/day4';
import { WorldReturn } from '@/components/world-return';
import { DeveloperWorkbench } from './developer-workbench';
import { WorldEnd } from './world-end';
import styles from './developer.module.css';
import '../world-fullscreen.css';

export function DeveloperWorld() {
  const featured = caseStudies[0];
  return (
    <div className={styles.studio}>
      <section className={styles.hero} id="workbench">
        <div className={styles.intro}>
          <WorldReturn world="developer" />
          <p className={styles.kicker}><b lang="ja">開発</b> / The Builder’s Lab</p>
          <h1 tabIndex={-1}>Think. <br />Build. <br /><em>Iterate.</em></h1>
          <p>Abitesh Pabbulate · Computer Science and Engineering at NIT Rourkela, class of 2028.</p>
          <div className={styles.heroLinks}>
            <a href="#sneak-peek">Explore Sneak-Peek ↓</a>
            <Link href="/resume">Resume ↗</Link>
          </div>
        </div>
        <DeveloperWorkbench projects={caseStudies.slice(0, 2).map(({ id, project }) => ({ id, name: project.name }))} />
      </section>

      <section id={featured.id} className={styles.featured} aria-labelledby="flagship-title">
        <div>
          <p className={styles.kicker}>Featured research &amp; development</p>
          <h2 id="flagship-title">{featured.project.name}</h2>
          <p className={styles.lead}>{featured.question}</p>
          <p>{featured.project.description}</p>
          <a href={featured.project.repo}>Read the public repository ↗</a>
        </div>
        <div className={styles.diagram}>
          <h3>From request to response</h3>
          <p>Illustrated from the public README.</p>
          <ol>
            {featured.architecture.map(({ name, description }) => (
              <li key={name}>
                <details>
                  <summary>{name}</summary>
                  <p>{description}</p>
                </details>
              </li>
            ))}
          </ol>
        </div>
        <CaseNotes entry={featured} />
      </section>

      <section className={styles.collection} id="projects">
        <p className={styles.kicker}>Selected projects</p>
        <h2>Systems in practice.</h2>
        <div className={styles.index}>
          {caseStudies.slice(1).map(entry => (
            <details key={entry.id} id={entry.id}>
              <summary><span>{entry.project.name}</span><small>{entry.project.stack}</small></summary>
              <div className={styles.caseBody}>
                <div>
                  <h3>{entry.question}</h3>
                  <p>{entry.project.description}</p>
                  <ol className={styles.pipeline}>
                    {entry.architecture.map(step => <li key={step.name}><strong>{step.name}</strong>{step.description}</li>)}
                  </ol>
                  <a href={entry.project.repo}>Read the public repository ↗</a>
                </div>
                <CaseNotes entry={entry} />
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.method} id="technical-interests" aria-labelledby="method-title">
        <div>
          <p className={styles.kicker}>Technical interests</p>
          <h2 id="method-title">Follow the request.</h2>
          <p>Across these projects, the request path runs through different kinds of data and has to stay understandable at every step.</p>
        </div>
        <dl>
          <div><dt>Backend engineering</dt><dd>Request lifecycles, APIs and background processing, as documented in Linkship.</dd></div>
          <div><dt>AI applications</dt><dd>Retrieval, context planning and evidence selection, as documented in Sneak-Peek.</dd></div>
          <div><dt>Data and systems</dt><dd>PostgreSQL, Redis and spatial data in the documented dispatch and analytics flows.</dd></div>
        </dl>
        <a href={profile.github}>GitHub profile ↗</a>
      </section>

      <div className={styles.ending}><WorldEnd world="developer" index="#projects" title="Keep exploring." /></div>
    </div>
  );
}

function CaseNotes({ entry }: { entry: (typeof caseStudies)[number] }) {
  return (
    <dl className={styles.notes}>
      <div><dt>Stack</dt><dd>{entry.project.stack}</dd></div>
      <div><dt>Status</dt><dd>{entry.status}</dd></div>
      <div><dt>Engineering decision</dt><dd>{entry.decision}</dd></div>
      <div><dt>Challenge</dt><dd>{entry.challenge}</dd></div>
      <div><dt>Evidence</dt><dd>{entry.evidence}</dd></div>
      <div><dt>Credit</dt><dd>Individual contribution and collaboration credits are pending owner confirmation.</dd></div>
    </dl>
  );
}
