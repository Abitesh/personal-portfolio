import Link from 'next/link';
import { worlds } from '@/content/portfolio';

export function WorldIndex() {
  return (
    <section id="worlds" className="editorial-section" tabIndex={-1} aria-labelledby="worlds-title">
      <p className="eyebrow"><span lang="ja">内なる世界</span> / THE INNER WORLD</p>
      <h2 id="worlds-title" className="display">One mind. <em>Four worlds.</em></h2>
      <div className="world-list">
        {worlds.map((world, index) => (
          <Link href={`/${world.slug}`} key={world.slug} className={`world-link theme-${world.slug}`}>
            <span className="eyebrow">0{index + 1} / <span lang="ja">{world.japanese}</span></span>
            <span className="world-name">{world.name}</span><span aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
