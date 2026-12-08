import Link from 'next/link';
import { personal } from '@/content/day5';
import { profile, worlds } from '@/content/portfolio';
import { MediaGallery } from './media';
import styles from './shared.module.css';
import { AnimatedBrand } from '@/components/branding/brand';

export function PortfolioFooter() {
  return (
    <footer className={styles.footer}>
      <div>
        <p className="eyebrow"><span lang="ja">次の章</span> / The next chapter</p>
        <p className={styles.footerTitle}>{profile.name}</p>
        <p>{profile.tagline}</p>
        <AnimatedBrand mark="signature" placement="footer" />
      </div>
      <nav aria-label="Portfolio footer worlds">
        {worlds.map(world => <Link href={'/' + world.slug} prefetch={false} key={world.slug}>{world.name}</Link>)}
      </nav>
      <nav aria-label="Portfolio footer links">
        <Link href="/about">About</Link>
        <Link href="/resume">Recruiter mode</Link>
        <Link href="/contact">Contact</Link>
        <a href={personal.contact.github}>GitHub ↗</a>
        <a href="#top">Back to top ↑</a>
      </nav>
    </footer>
  );
}

export function PortfolioJourney({ about = false }: { about?: boolean }) {
  return (
    <section className={styles.journey} aria-labelledby="journey-heading">
      <div>
        <p className="eyebrow"><span lang="ja">次の章</span> / Personal journey</p>
        <h2 className="display" id="journey-heading">More than <em>one thing.</em></h2>
      </div>
      <ol>
        {personal.milestones.map(milestone => (
          <li key={milestone.title}>
            <span>{milestone.when}</span><div><strong>{milestone.title}</strong><p>{milestone.description}</p></div>
          </li>
        ))}
      </ol>
      {about && personal.photographs.length > 0 && <MediaGallery items={personal.photographs} name="Personal photographs" fan />}
      <div className="actions">
        {about ? <Link className="button" href="/contact">Get in touch ↗</Link> : <Link className="button" href="/about">Read the story ↗</Link>}
        <Link className="button secondary" href="/resume">Recruiter mode ↗</Link>
      </div>
    </section>
  );
}
