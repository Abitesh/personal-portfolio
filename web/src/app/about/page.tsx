import Link from 'next/link';
import { profile, worlds } from '@/content/portfolio';
import { PortfolioJourney } from '@/components/day5/shared-portfolio';
import styles from '@/components/day5/shared.module.css';

export const metadata = { title: 'About' };
export default function About() {
  return (
    <>
      <section className={styles.aboutHero}>
        <div>
          <p className="eyebrow"><span lang="ja">自己紹介</span> / About</p>
          <h1 className="display">Abitesh <em>Pabbulate.</em></h1>
        </div>
        <div>
          <p className="editorial">One mind. Four worlds.</p>
          <p>I study Computer Science and Engineering at NIT Rourkela. I’m drawn to how information finds its shape, whether it’s a backend system, a visual composition, an edit or a volleyball play.</p>
          <p>{profile.education}</p>
        </div>
      </section>
      <section className={styles.perspectives}>
        <h2>Four ways to work.</h2>
        <ol>{worlds.map(world => (
          <li key={world.slug} className={`theme-${world.slug}`}>
            <div><strong>{world.name}</strong><p>{world.slug === 'volleyball' ? 'Outside Hitter · Jersey No. 1 · Previous setter experience' : world.detail}</p></div>
            <Link href={'/' + world.slug} prefetch={false} aria-label={`Explore the ${world.name} world`}>Explore ↗</Link>
          </li>
        ))}</ol>
      </section>
      <PortfolioJourney about />
    </>
  );
}
