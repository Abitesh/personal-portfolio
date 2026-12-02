import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { worlds } from '@/content/portfolio';
import { DeveloperWorld } from '@/components/worlds/developer-world';
import { DesignerWorld } from '@/components/worlds/designer-world';
import { WorldReturn } from '@/components/world-return';

type Props = { params: Promise<{ world: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return worlds.map(({ slug }) => ({ world: slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { world } = await params;
  const entry = worlds.find(item => item.slug === world);
  return { title: entry?.name ?? 'World' };
}

export default async function WorldPage({ params }: Props) {
  const { world } = await params;
  const entry = worlds.find(item => item.slug === world);
  if (!entry) notFound();
  if (entry.slug === 'developer') return <DeveloperWorld />;
  if (entry.slug === 'designer') return <DesignerWorld />;
  return (
    <div className={`world-page theme-${entry.slug}`}>
      <section className="editorial-section world-hero">
        <WorldReturn world={entry.slug} />
        <p className="eyebrow"><span lang="ja">{entry.japanese}</span> / {entry.name}</p>
        <h1 className="display" tabIndex={-1}>{entry.heading}</h1>
        <p className="editorial">{entry.title}</p>
        <p>{entry.description}</p><p className="eyebrow">{entry.detail}</p>
      </section>
      <section className="editorial-section world-content">
        <h2>Selected work</h2>
        <p className="preview-note">Development preview · {entry.pending}</p>
        <Link className="button" href="/#worlds">Explore another world ↗</Link>
      </section>
    </div>
  );
}
