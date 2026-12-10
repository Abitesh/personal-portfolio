import { clubCases, designChapters, editorialStudies, type DesignCase } from '@/content/day4';
import { WorldReturn } from '@/components/world-return';
import { Gallery, InkStudy } from './gallery';
import { WorldEnd } from './world-end';
import { BookOpening, PosterShowcase, InterfacePreview, ShirtShowcase } from './designer-exhibits';
import styles from './designer.module.css';
import exhibits from './designer-exhibits.module.css';
import { DesignerImage } from './designer-image';
import { loadDesignerAssets } from './designer-private';
import { processArtwork } from './designer-assets';

export async function DesignerWorld() {
  const assets = await loadDesignerAssets();
  const intro = assets['intro.webp'];
  const before = assets['process-before.webp'], after = assets['process-after.webp'];
  const studies = before && after ? processArtwork.map((item, i) => ({ id: item.id, title: item.title, caption: item.caption, alt: item.title, ...[before, after][i] })) : editorialStudies;
  return (
    <div className={styles.publication} data-designer-publication>
      <BookOpening coverSource={assets['book.webp']?.src}>
        <section className={styles.hero} id="the-designer">
          <div className={styles.intro}>
            <WorldReturn world="designer" />
            <p className={styles.kicker}><b lang="ja">創造</b> / THE VISUAL CHAPTERS</p>
            <h1 tabIndex={-1}>Design is <br />my <em>language.</em></h1>
            <p>Visual communication, interfaces and creative leadership.</p>
            <a href="#posters">Explore selected work <span aria-hidden="true">↓</span></a>
          </div>
          <div className={styles.cover}>
            {intro ? <DesignerImage src={intro.src} alt="Beyond the Horizon — double-exposure-inspired mountain portrait" eager className={styles.introArtwork} fallback={<><InkStudy study="rhythm" /><span aria-hidden="true" lang="ja">創<br />造</span></>} /> : <><InkStudy study="rhythm" /><span aria-hidden="true" lang="ja">創<br />造</span></>}
          </div>
          <p className={styles.folio}><span>Abitesh Pabbulate</span><span>01 / The Designer</span></p>
        </section>
        <div className={`${styles.archive} ${exhibits.archiveFlow}`}>
          {designChapters.map(chapter => chapter.id === 'posters' ? (
            <div key={chapter.id} id="chapters">
              <PosterShowcase assets={assets} />
              {chapter.cases.map(entry => <DesignCaseStudy entry={entry} key={entry.name} />)}
            </div>
          ) : chapter.id === 'identity' ? (
            <div key={chapter.id}>
              <ShirtShowcase assets={assets} />
              {chapter.cases.map(entry => <DesignCaseStudy entry={entry} key={entry.name} />)}
            </div>
          ) : (
            <section key={chapter.id} id={chapter.id} className={styles.chapter}>
              <span className={styles.chapterNumber} aria-hidden="true">{chapter.index}</span>
              <div>
                <h2>{chapter.title}</h2>
                {chapter.id === 'interfaces' && <InterfacePreview />}
                {chapter.cases.length ? chapter.cases.map(entry => <DesignCaseStudy entry={entry} key={entry.name} />)
                  : <p className={styles.pending}>{chapter.pending}</p>}
              </div>
            </section>
          ))}
        </div>

        <section className={styles.leadership} id="leadership">
          <div><p className={styles.kicker}>05 / Creative leadership</p><h2>Design Head<br />at 3D Club.</h2></div>
          <div><p className={styles.duration}>2025–2027</p><p>NIT Rourkela · Figma, Canva and Adobe Photoshop.</p>
            {clubCases.length ? clubCases.map(entry => <DesignCaseStudy entry={entry} key={entry.name} />)
              : <p>I designed the NovaGRID promotional poster for the November 15 event, which had more than 200 participants (self-reported). Design Forge is an upcoming flagship design event planned for February. Event artwork and photographs are pending.</p>}</div>
        </section>

        <section className={styles.process} id="process">
          <p className={styles.kicker}>06 / Creative process</p>
          <h2>Building a visual rhythm.</h2>
          <p>{before && after ? 'Dream Bigger — from the unfinished draft to the developed composition.' : 'Two original illustrations for this site explore panel composition and print texture. The exhibition above will house the portfolio work.'}</p>
          <Gallery items={studies} name="Editorial studies" />
        </section>
        <div className={styles.ending}><WorldEnd world="designer" index="#the-designer" title="Turn the page." /></div>
      </BookOpening>
    </div>
  );
}

function DesignCaseStudy({ entry }: { entry: DesignCase }) {
  return (
    <article className={styles.designCase}>
      <h3>{entry.name}</h3>
      <p>{entry.context}</p>
      <dl>
        <div><dt>Objective</dt><dd>{entry.objective}</dd></div>
        <div><dt>Role</dt><dd>{entry.role}</dd></div>
        <div><dt>Direction</dt><dd>{entry.direction}</dd></div>
        <div><dt>Tools</dt><dd>{entry.tools.join(' · ')}</dd></div>
      </dl>
      <details><summary>Process and iterations</summary>
        <ol>{entry.process.map(item => <li key={item}>{item}</li>)}</ol>
        {entry.iterations?.length ? <ul>{entry.iterations.map(item => <li key={item}>{item}</li>)}</ul> : null}
      </details>
      {entry.outcome && <p>{entry.outcome}</p>}
      <Gallery items={entry.media} name={entry.name + ' artwork'} />
    </article>
  );
}
