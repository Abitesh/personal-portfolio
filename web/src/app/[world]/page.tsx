import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { worlds } from '@/content/portfolio';
import { DeveloperWorld } from '@/components/worlds/developer-world';
import { DesignerWorld } from '@/components/worlds/designer-world';
import { EditorWorld } from '@/components/day5/editor-world';
import { VolleyballWorld } from '@/components/day5/volleyball-world';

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
  if (entry.slug === 'editor') return <EditorWorld />;
  return <VolleyballWorld />;
}
