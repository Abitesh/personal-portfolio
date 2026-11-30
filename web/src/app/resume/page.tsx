import Link from 'next/link';
import { profile } from '@/content/portfolio';
import { ProjectList } from '@/components/project-list';

export const metadata = { title: 'Resume' };
export default function Resume() {
  return (
    <div className="editorial-section resume-page">
      <p className="eyebrow">RECRUITER MODE / HTML FIRST</p>
      <h1 className="display">{profile.name}</h1><p>{profile.interests}</p>
      <p>{profile.education}</p>
      <div className="actions"><a className="button" href={profile.github}>GitHub ↗</a><Link className="button secondary" href="/contact">Contact ↗</Link></div>
      <p className="preview-note">Updated resume PDF and professional contact details are pending. No placeholder download.</p>
      <h2>Selected projects</h2><p>Project scope based on repository documentation; final case studies pending.</p><ProjectList />
      <h2>Leadership and athletics</h2><p>Design Head, 3D Club · NIT Rourkela. Institute volleyball player · Outside hitter · #1.</p>
      <Link href="/#worlds">Explore creative worlds ↗</Link>
    </div>
  );
}
