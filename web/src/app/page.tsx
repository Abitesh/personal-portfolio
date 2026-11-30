import { OpeningExperience } from '@/experience/opening-experience';
import { WorldIndex } from '@/components/world-index';
import Link from 'next/link';

export default function Home() {
  return (
    <>
      <OpeningExperience />
      <WorldIndex />
      <section className="editorial-section journey">
        <p className="eyebrow">次の章 / THE NEXT CHAPTER</p>
        <h2 className="display">More than <em>one thing.</em></h2>
        <p>Technology, creativity and sport. Explore the work, the journey and what comes next.</p>
        <div className="actions"><Link className="button" href="/about">About me ↗</Link><Link className="button secondary" href="/resume">Recruiter mode ↗</Link></div>
      </section>
    </>
  );
}
