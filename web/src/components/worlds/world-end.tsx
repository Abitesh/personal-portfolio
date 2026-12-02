import Link from 'next/link';
import { worlds, type World } from '@/content/portfolio';
import { WorldReturn } from '@/components/world-return';

export function WorldEnd({ world, index, title }: { world: World['slug']; index: string; title: string }) {
  return (
    <section aria-label="Continue exploring">
      <h2>{title}</h2>
      <nav aria-label="Continue exploring">
        <WorldReturn world={world} secondary />
        <a href={index}>Explore this world again ↑</a>
        {worlds.filter(entry => entry.slug !== world).map(entry =>
          <Link key={entry.slug} href={'/' + entry.slug} prefetch={false}>{entry.name} ↗</Link>
        )}
        <Link href="/about">About ↗</Link>
        <Link href="/resume">Resume ↗</Link>
        <Link href="/contact">Contact ↗</Link>
      </nav>
    </section>
  );
}
