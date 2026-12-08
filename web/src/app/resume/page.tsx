import Link from 'next/link';
import { profile } from '@/content/portfolio';
import { personal } from '@/content/day5';
import { ProjectList } from '@/components/project-list';
import { PrintResume } from '@/components/day5/print-resume';
import styles from '@/components/day5/shared.module.css';
import { BrandMark } from '@/components/branding/brand';

export const metadata = { title: 'Resume' };
export default function Resume() {
  return (
    <article className={`editorial-section resume-page ${styles.resume}`}>
      <header>
        <BrandMark mark="signature" variant="black" placement="resume" />
        <p className="eyebrow">Resume</p>
        <h1 className="display">{profile.name}</h1>
        <p>{profile.interests}</p>
        <div className="actions">
          {personal.resumePdf && <a className="button" href={personal.resumePdf} download>Download resume PDF ↓</a>}
          <PrintResume />
          <a href={personal.contact.github}>GitHub ↗</a><Link href="/contact">Contact ↗</Link>
        </div>
      </header>
      <section><h2>Education</h2><p>{profile.education}</p></section>
      <section><h2>Selected projects</h2>
        <p>Project scope is based on public repository documentation.</p><ProjectList />
      </section>
      <section><h2>Technical interests and tools</h2>
        <p>Backend development, LLM applications and retrieval-augmented generation. Project stacks include TypeScript, Python, Java, PostgreSQL, Redis and PostGIS.</p>
      </section>
      <section><h2>Leadership and athletics</h2>
        <p>Design Head, 3D Club at NIT Rourkela · 2025–2027.</p>
        <p>Volleyball · Outside Hitter, No. 1 · Prior setter experience.</p>
      </section>
    </article>
  );
}
